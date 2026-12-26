import { fail, readBody } from '@/lib/http';
import { demands } from '@/lib/community';
import { callLLMJSON } from '@/lib/llm';
import { rankJobs } from '@/lib/matching.mjs';

export async function POST(req) {
  const body = await readBody(req);
  if (!body) return fail('请求格式错误');

  const studentSkills = Array.isArray(body.studentSkills) ? body.studentSkills.filter(item => typeof item?.name === 'string') : [];
  const targets = Array.isArray(body.targets) ? body.targets.filter(item =>
    typeof item?.title === 'string' && item.title.trim() && (!item.city || typeof item.city === 'string')) : [];
  const genPath = !!body.genPath && !!process.env.DEEPSEEK_KEY;
  const jobs = demands().filter(job => !body.jobId || job._id === body.jobId);
  const results = rankJobs(jobs, targets, studentSkills);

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
