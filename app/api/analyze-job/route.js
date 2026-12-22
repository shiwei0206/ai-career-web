// 分析岗位 JD → 结构化技能清单（平移 cloudfunctions/analyzeJob）
import { callLLMJSON } from '@/lib/llm';

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch (e) {
    return Response.json({ ok: false, msg: '请求格式错误' }, { status: 400 });
  }

  const jd = (body.jd || '').trim();
  if (!jd) return Response.json({ ok: false, msg: '岗位描述不能为空' }, { status: 400 });

  const sys =
    '你是一名资深 HR 和技术面试官。请从岗位描述(JD)中抽取应聘者需要掌握的技能，' +
    '按 [专业技能 / 软技能 / 加分项] 分类，并为每个技能标注重要程度 weight(1-5)。' +
    '只返回合法 JSON，不要任何解释文字。';
  const user =
    `岗位描述：\n${jd}\n\n` +
    '输出格式：{"skills":[{"name":"技能名","category":"专业技能|软技能|加分项","weight":1}]}';

  try {
    const parsed = await callLLMJSON(
      [
        { role: 'system', content: sys },
        { role: 'user', content: user }
      ],
      { temperature: 0.3 }
    );
    const skills = Array.isArray(parsed.skills) ? parsed.skills : [];
    return Response.json({ ok: true, skills });
  } catch (err) {
    return Response.json({ ok: false, msg: '技能分析失败：' + err.message });
  }
}
