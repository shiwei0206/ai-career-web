// 人岗匹配 + 差距提升路径（平移 cloudfunctions/match 的匹配算法与 genPath）
import { callLLMJSON } from '@/lib/llm';

// 加权匹配：学生技能 vs 岗位技能（按名称归一化后匹配，累加岗位侧权重）
export function computeScore(studentSkills, jobSkills) {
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

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch (e) {
    return Response.json({ ok: false, msg: '请求格式错误' }, { status: 400 });
  }

  const studentSkills = Array.isArray(body.studentSkills) ? body.studentSkills : [];
  const jobs = Array.isArray(body.jobs) ? body.jobs : [];
  const genPath = !!body.genPath;

  // 计算每个岗位的匹配度
  const results = jobs
    .map((job) => {
      const { score, matched, gap } = computeScore(studentSkills, job.skills || []);
      return {
        jobId: job._id,
        title: job.title,
        company: job.company,
        score,
        matchedSkills: matched,
        gapSkills: gap
      };
    })
    .sort((a, b) => b.score - a.score);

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

  return Response.json({ ok: true, results, path });
}
