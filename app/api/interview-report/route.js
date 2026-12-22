// 面试复盘报告（平移 cloudfunctions/interviewReport）
import { callLLMJSON } from '@/lib/llm';

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch (e) {
    return Response.json({ ok: false, msg: '请求格式错误' }, { status: 400 });
  }

  const history = Array.isArray(body.history) ? body.history : [];
  const resume = body.resume || {};
  if (history.length === 0) return Response.json({ ok: false, msg: '没有面试记录' });

  const sys =
    '你是一名资深的面试复盘顾问。请根据学生的简历与整场面试问答，客观诊断其短板并给出改进建议。' +
    '评估维度：专业能力、表达逻辑、项目深度、综合素质。给出总分(0-100)并明确指出答得浅、缺失的技能。' +
    '只返回合法 JSON，不要任何解释文字。';
  const user =
    `学生简历：${JSON.stringify(resume)}\n完整问答：${JSON.stringify(history)}\n\n` +
    '输出格式：{"summary":"总体评价","score":85,"weakPoints":[{"维度":"专业能力","问题":"...","建议":"..."}],' +
    '"suggestions":["学习建议1","学习建议2"]}';

  try {
    const report = await callLLMJSON(
      [
        { role: 'system', content: sys },
        { role: 'user', content: user }
      ],
      { temperature: 0.4, timeout: 90000 }
    );
    return Response.json({ ok: true, report });
  } catch (err) {
    return Response.json({ ok: false, msg: '报告生成失败：' + err.message });
  }
}
