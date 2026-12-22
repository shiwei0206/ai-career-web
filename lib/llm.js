// 服务端共享：DeepSeek LLM 调用（仅在 /api 路由内使用，Key 不下发前端）

const DEEPSEEK_KEY = process.env.DEEPSEEK_KEY || '';
const DEEPSEEK_URL = process.env.DEEPSEEK_URL || 'https://api.deepseek.com/chat/completions';

export async function callLLM(messages, { temperature = 0.4, timeout = 60000 } = {}) {
  if (!DEEPSEEK_KEY || DEEPSEEK_KEY === 'sk-xxxxxxxxxxxxxxxx') {
    throw new Error('未配置 DEEPSEEK_KEY，请在 .env.local 或 Vercel 环境变量中设置');
  }

  let res;
  try {
    res = await fetch(DEEPSEEK_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${DEEPSEEK_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages,
        temperature,
        response_format: { type: 'json_object' }
      }),
      signal: AbortSignal.timeout(timeout)
    });
  } catch (e) {
    if (e.name === 'TimeoutError') throw new Error('AI 请求超时，请重试');
    throw new Error('无法连接 AI 服务');
  }

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`AI 服务错误(${res.status})：${text.slice(0, 200)}`);
  }

  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  if (!content) throw new Error('AI 返回为空');
  return content;
}

export async function callLLMJSON(messages, opts) {
  const text = await callLLM(messages, opts);
  try {
    return JSON.parse(text);
  } catch (e) {
    throw new Error('AI 返回解析失败，请重试');
  }
}
