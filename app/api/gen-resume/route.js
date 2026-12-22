// 生成简历（平移 cloudfunctions/genResume）
import { callLLMJSON } from '@/lib/llm';

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch (e) {
    return Response.json({ ok: false, msg: '请求格式错误' }, { status: 400 });
  }

  const basic = body.basic || {};
  const skills = Array.isArray(body.skills) ? body.skills : [];
  const projects = Array.isArray(body.projects) ? body.projects : [];

  if (!basic.name && skills.length === 0) {
    return Response.json({ ok: false, msg: '信息不足，请先完善资料或技能' }, { status: 400 });
  }

  const sys =
    '你是一名专业的简历顾问。请根据学生的个人信息、技能与项目经历生成一份中文简历各板块内容。' +
    '必须遵守：1) 使用 STAR 法则描述项目经历；2) 不编造不存在的内容；3) 语言精炼、重点突出；' +
    '4) 整体控制在 A4 纸一页以内。只返回合法 JSON，不要任何解释文字。';
  const user =
    `个人信息：${JSON.stringify(basic)}\n已掌握技能：${JSON.stringify(skills)}\n项目/实践经历：${JSON.stringify(projects)}\n\n` +
    '输出格式：{"summary":"个人总结一句话","skills":[{"name":"技能","level":"熟练|掌握|了解"}],' +
    '"experience":[{"title":"项目/经历名","role":"担任角色","points":["要点1","要点2"]}],' +
    '"selfEval":"自我评价"}';

  try {
    const resume = await callLLMJSON(
      [
        { role: 'system', content: sys },
        { role: 'user', content: user }
      ],
      { temperature: 0.4, timeout: 90000 }
    );
    resume.name = basic.name || '';
    resume.contact = [basic.phone, basic.email].filter(Boolean).join(' · ');
    return Response.json({ ok: true, resume });
  } catch (err) {
    return Response.json({ ok: false, msg: '简历生成失败：' + err.message });
  }
}
