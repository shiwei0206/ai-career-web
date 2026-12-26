import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import next from 'next';

const root = process.cwd();
const sandbox = await mkdtemp(join(tmpdir(), 'career-test-'));
let app, server, origin;
const model = createServer(async (req, res) => {
  let text = '';
  for await (const chunk of req) text += chunk;
  const { messages } = JSON.parse(text);
  const prompt = messages[0].content;
  let output;
  if (prompt.includes('复盘')) output = { score: 85, summary: '复盘完成' };
  else if (prompt.includes('面试官，正在')) output = { question: prompt.includes('一面：') ? '专业题' : '综合题' };
  else if (prompt.includes('简历顾问')) output = { summary: '简历草稿', experience: [] };
  else if (prompt.includes('职业规划')) output = { path: [{ step: '练习 CSS' }] };
  else output = { skills: [{ name: 'React' }] };
  res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(output) } }] }));
});

async function listen(service) {
  service.listen(0, '127.0.0.1');
  await once(service, 'listening');
  return 'http://127.0.0.1:' + service.address().port;
}

before(async () => {
  // 项目使用当前工作目录存储社区数据，测试仅在临时目录写入。
  process.chdir(sandbox);
  process.env.DEEPSEEK_KEY = 'local-test';
  process.env.DEEPSEEK_URL = await listen(model);
  app = next({ dev: false, dir: root });
  await app.prepare();
  server = createServer(app.getRequestHandler());
  origin = await listen(server);
});

after(async () => {
  server?.close();
  model.close();
  await app?.close();
  process.chdir(root);
  await rm(sandbox, { recursive: true, force: true });
});

async function post(route, data, cookie = '', status = 200) {
  const res = await fetch(origin + '/api/' + route, {
    method: 'POST', headers: { 'Content-Type': 'application/json', cookie },
    body: JSON.stringify(data)
  });
  assert.equal(res.status, status, route);
  const body = await res.json();
  assert.equal(body.ok, status === 200, body.msg);
  return { ...body, cookie: res.headers.get('set-cookie')?.split(';')[0] };
}

test('页面与个人中心跳转', async () => {
  for (const path of ['/', '/account', '/profile', '/skill', '/match', '/match/import', '/resume', '/interview', '/job']) {
    const res = await fetch(origin + path);
    assert.equal(res.status, 200, path);
    if (path === '/job') assert.equal(res.url, origin + '/profile');
    await res.text();
  }
});

test('注册、岗位共享、批量去重及退出', async () => {
  assert.equal(process.cwd(), sandbox);
  const credentials = { login: 'demo', password: 'local-test', role: 'teacher' };
  const { cookie } = await post('account', { ...credentials, action: 'register' });
  assert.ok(cookie);
  const { id } = await post('demands', { title: '开发', company: '示例', jd: '开发应用', keywords: 'React、React' }, cookie);
  const { results } = await post('match', { jobId: id });
  assert.equal(results[0].skills.length, 1);
  assert.equal((await post('demands', { batch: true }, cookie)).count, 3);
  assert.equal((await post('demands', { batch: true }, cookie)).count, 0);
  await post('account', { action: 'logout' }, cookie);
  await post('demands', { batch: true }, cookie, 401);
  await post('account', { ...credentials, action: 'login' });
});

test('岗位分析、匹配和提升路径（本地模拟模型）', async () => {
  const { skills } = await post('analyze-job', { jd: '使用 React' });
  const { results, path } = await post('match', {
    jobId: 'front', studentSkills: skills, genPath: true,
    targets: [{ title: '前端开发工程师', city: '杭州', salary: '10–15K' }]
  });
  assert.equal(results[0].score, 87);
  assert.equal(path[0].step, '练习 CSS');
});

test('简历、六轮问答与复盘（本地模拟模型）', async () => {
  const { resume } = await post('gen-resume', { basic: { name: '示例' } });
  assert.equal(resume.summary, '简历草稿');
  const history = [];
  for (let round = 1; round <= 6; round++) {
    const { question, done } = await post('interview-question', { resume, history, round });
    assert.equal(question, round <= 3 ? '专业题' : '综合题');
    assert.equal(done, round === 6);
    history.push({ question, answer: '示例回答' });
  }
  const { report } = await post('interview-report', { resume, history });
  assert.equal(report.score, 85);
});

test('请求格式错误时返回可读提示', async () => {
  for (const route of ['analyze-job', 'match', 'gen-resume', 'interview-question', 'interview-report']) {
    await post(route, null, '', 400);
  }
});
