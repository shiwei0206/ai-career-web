import { demands } from '@/lib/community';
import { callLLMJSON } from '@/lib/llm';

// 加权匹配：学生技能 vs 岗位技能（按名称归一化后匹配，累加岗位侧权重）
function computeScore(studentSkills, jobSkills) {
  if (!jobSkills || jobSkills.length === 0) return { score: 0, matched: [], gap: jobSkills || [] };

  const stu = new Set((studentSkills || []).map((s) => (s.name || '').trim().toLowerCase()));
  let totalWeight = 0;
  let hitWeight = 0;
  const matched = [];
  const gap = [];

  jobSkills.forEach((s) => {
    const w = Number(s.weight) || 1;
    totalWeight += w;
    if (stu.has((s.name || '').trim().toLowerCase())) {
      hitWeight += w;
      matched.push(s);
    } else {
      gap.push(s);
    }
  });

  const score = totalWeight === 0 ? 0 : Math.round((hitWeight / totalWeight) * 100);
  return { score, matched, gap };
}

function occupation(title) {
  return String(title).normalize('NFKC').toLowerCase()
    .replace(/初级|高级|中级|资深|实习生?|工程师|开发人员|岗位|[\s·-]/g, '');
}

function similarity(left, right) {
  const wanted = occupation(left);
  const offered = occupation(right);
  if (!wanted || !offered) return 0;
  if (wanted === offered) return 100;
  if (wanted.includes(offered) || offered.includes(wanted)) return 90;
  const pairs = text => new Set(Array.from(text.slice(1), (_, index) => text.slice(index, index + 2)));
  const first = pairs(wanted);
  const second = pairs(offered);
  const overlap = [...first].filter(pair => second.has(pair)).length;
  return Math.round(200 * overlap / (first.size + second.size || 1));
}

function salaryRange(value) {
  const match = String(value || '').normalize('NFKC').trim().match(/^(\d+(?:\.\d+)?)\s*k?\s*[-~–—至]\s*(\d+(?:\.\d+)?)\s*k$/i);
  if (!match || Number(match[1]) > Number(match[2])) return null;
  return [Number(match[1]), Number(match[2])];
}

function compare(target, job, skillScore) {
  const parts = [{ label: '岗位名称', value: similarity(target.title, job.title), weight: 60 }];
  if (target.city && target.city !== '不限' && job.city && job.city !== '不限') {
    const city = text => text.trim().replace(/市$/, '');
    parts.push({ label: '城市', value: city(target.city) === city(job.city) ? 100 : 0, weight: 10 });
  }
  const wanted = salaryRange(target.salary);
  const offered = salaryRange(job.salary);
  if (wanted && offered) {
    const overlap = wanted[0] <= offered[1] && offered[0] <= wanted[1];
    parts.push({ label: '薪资区间重叠', value: overlap ? 100 : 0, weight: 10 });
  }
  if (skillScore !== null) parts.push({ label: '技能覆盖', value: skillScore, weight: 20 });
  const total = parts.reduce((sum, part) => sum + part.weight, 0);
  const score = Math.round(parts.reduce((sum, part) => sum + part.weight * part.value, 0) / total);
  return { score, parts, target: target.title };
}

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch (e) {
    return Response.json({ ok: false, msg: '请求格式错误' }, { status: 400 });
  }

  const studentSkills = Array.isArray(body?.studentSkills) ? body.studentSkills.filter(item => typeof item?.name === 'string') : [];
  const targets = Array.isArray(body?.targets) ? body.targets.filter(item =>
    typeof item?.title === 'string' && item.title.trim() && (!item.city || typeof item.city === 'string')) : [];
  const genPath = !!body?.genPath && !!process.env.DEEPSEEK_KEY;
  const results = demands()
    .filter(job => !body?.jobId || job._id === body.jobId)
    .map(job => {
      const { score, matched, gap } = computeScore(studentSkills, job.skills);
      const skillScore = studentSkills.length && job.skills.length ? score : null;
      const best = targets.map(target => compare(target, job, skillScore))
        .sort((left, right) => right.score - left.score)[0];
      return {
        ...job, jobId: job._id, score: null, ...best,
        matchedSkills: matched, gapSkills: gap
      };
    })
    .sort((left, right) => right.score - left.score);

  // 若请求生成差距分析路径
  let path = null;
  if (genPath && results.length > 0) {
    const top = results[0];
    const sys =
      '你是职业规划导师。针对学生现有技能与目标岗位的能力差距，给出可落地的学习提升路径。只返回合法 JSON。';
    const user =
      `学生技能：${JSON.stringify(studentSkills)}\n目标岗位：${top.title}，要求技能：${JSON.stringify(top.gapSkills)}\n` +
      '输出格式：{"path":[{"step":"步骤","why":"原因","resource":"学习资源/方式"}]}';
    try {
      const parsed = await callLLMJSON(
        [
          { role: 'system', content: sys },
          { role: 'user', content: user }
        ],
        { temperature: 0.4 }
      );
      path = parsed.path || [];
    } catch (e) {
      path = null;
    }
  }

  return Response.json({ ok: true, results, path, canGeneratePath: !!process.env.DEEPSEEK_KEY });
}
