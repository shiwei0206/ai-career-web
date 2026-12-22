// 模拟面试：动态生成下一个问题（平移 cloudfunctions/interviewQuestion）
import { callLLMJSON } from '@/lib/llm';

const MAX_ROUNDS = 6; // 一面 3 轮 + 二面 3 轮

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch (e) {
    return Response.json({ ok: false, msg: '请求格式错误' }, { status: 400 });
  }

  const history = Array.isArray(body.history) ? body.history : [];
  const resume = body.resume || {};
  const round = body.round || 1;
  const answer = body.answer || '';

  const stage = round <= 3 ? '一面：专业深度面试' : '二面：综合素质面试';
  const sys =
    '你是一名经验丰富的技术面试官，正在进行' + stage + '。' +
    '请基于学生简历与其历史回答，生成下一个有针对性的问题：' +
    '一面侧重专业技能深度、项目细节与追问；二面侧重沟通协作、问题解决、职业规划、价值观。' +
    '问题要贴近真实面试，避免重复，难度循序渐进。只返回合法 JSON，不要任何解释文字。';

  const user =
    `学生简历：${JSON.stringify(resume)}\n历史问答：${JSON.stringify(history)}\n` +
    (answer ? `学生刚刚回答：${answer}\n` : '') +
    `当前是第 ${round} 轮。\n输出格式：{"question":"面试问题"}`;

  try {
    const parsed = await callLLMJSON(
      [
        { role: 'system', content: sys },
        { role: 'user', content: user }
      ],
      { temperature: 0.7 }
    );
    const question = (parsed.question || '').trim();
    if (!question) return Response.json({ ok: false, msg: '生成问题失败' });
    return Response.json({ ok: true, question, round, done: round >= MAX_ROUNDS });
  } catch (err) {
    return Response.json({ ok: false, msg: '提问失败：' + err.message });
  }
}
