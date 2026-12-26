import { fail, readBody } from '@/lib/http';
import { randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { cookies } from 'next/headers';
import { readCommunity, saveCommunity, sessionId, digest } from '@/lib/community';
import { roles } from '@/lib/demands';

const derive = promisify(scrypt);
const lifetime = 7 * 86400;

export async function POST(req) {
  if (!req.headers.get('content-type')?.startsWith('application/json')) return fail('请求格式错误');
  const body = await readBody(req);
  const { action, role, password } = body || {};
  const login = String(body?.login || '').trim().toLowerCase();
  const previous = sessionId();
  if (action === 'logout') {
    const data = readCommunity();
    data.sessions = data.sessions.filter(item => item.id !== previous);
    saveCommunity(data);
    cookies().delete('career-session');
    return Response.json({ ok: true });
  }
  if (!['login', 'register'].includes(action) || !login || login.length > 64 ||
      typeof password !== 'string' || password.length < 8 || password.length > 128) {
    return fail('请填写账号和 8 至 128 位密码');
  }
  const existing = readCommunity().accounts.find(item => item.login === login);
  const salt = existing?.salt || randomBytes(16).toString('hex');
  const hash = await derive(password, salt, 64);
  const data = readCommunity();
  let account = existing;
  if (action === 'register') {
    if (!Object.hasOwn(roles, role)) return fail('请选择有效身份');
    if (data.accounts.some(item => item.login === login)) return fail('账号已注册，请直接登录');
    account = { id: randomUUID(), login, role, salt, hash: hash.toString('hex') };
    data.accounts.push(account);
  } else if (!existing || !timingSafeEqual(hash, Buffer.from(existing.hash, 'hex'))) {
    return fail('账号或密码错误', 401);
  }
  const token = randomBytes(32).toString('hex');
  data.sessions = data.sessions.filter(item => item.expires > Date.now() && item.id !== previous);
  data.sessions.push({ id: digest(token), userId: account.id, expires: Date.now() + lifetime * 1000 });
  saveCommunity(data);
  cookies().set('career-session', token, { httpOnly: true, sameSite: 'lax', secure: req.url.startsWith('https:'), path: '/', maxAge: lifetime });
  return Response.json({ ok: true });
}
