import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { cookies } from 'next/headers';
import { samples } from './demands';

const directory = join(process.cwd(), '.career-data');
const file = join(directory, 'community.json');

export function readCommunity() {
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { accounts: [], sessions: [], jobs: [] };
}

export function saveCommunity(data) {
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  writeFileSync(file + '.tmp', JSON.stringify(data), { mode: 0o600 });
  renameSync(file + '.tmp', file);
}

export function digest(token) {
  return createHash('sha256').update(token).digest('hex');
}

export function sessionId() {
  return digest(cookies().get('career-session')?.value || '');
}

export function currentUser(data = readCommunity()) {
  const id = sessionId();
  const session = data.sessions.find(item => item.id === id && item.expires > Date.now());
  const account = session && data.accounts.find(item => item.id === session.userId);
  if (!account) return null;
  const { id: userId, login, role } = account;
  return { id: userId, login, role };
}

export function demands() {
  return [...readCommunity().jobs, ...samples].map(({ author, ...job }) => job);
}

export function fail(msg, status = 400) {
  return Response.json({ ok: false, msg }, { status });
}
