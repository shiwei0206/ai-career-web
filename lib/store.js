'use client';

function storageKey(key) {
  const account = document.body.dataset.account;
  return account ? 'ai-career:' + account + ':' + key : 'ai-career:' + key;
}
export function pathKey(jobId) {
  return storageKey('path:' + jobId);
}

const KEYS = {
  user: 'user',
  jobs: 'jobs',
  skills: 'skills',
  resume: 'resume',
  interviews: 'interviews'
};

function read(key, fallback) {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(storageKey(key));
    return raw == null ? fallback : JSON.parse(raw);
  } catch (e) {
    return fallback;
  }
}

function write(key, value) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(storageKey(key), JSON.stringify(value));
  } catch (e) {
    if (key !== KEYS.interviews) throw e;
    console.error('[store] write failed', key, e);
  }
}

function genId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

// ---- 用户资料 ----
export function getUser() {
  return read(KEYS.user, null);
}

export function saveUser(profile) {
  const user = { ...(getUser() || {}), ...profile, updatedAt: Date.now() };
  write(KEYS.user, user);
  return user;
}

// ---- 私人求职意向（固定使用 jobs 键，保留已有档案）----
export function listTargets() {
  return read(KEYS.jobs, []);
}

export function addTarget(job) {
  const jobs = listTargets();
  const record = { ...job, _id: genId(), createdAt: Date.now() };
  jobs.unshift(record);
  write(KEYS.jobs, jobs);
  return record;
}

export function updateTarget(job) {
  const jobs = listTargets();
  const index = jobs.findIndex((item) => item._id === job._id);
  if (index < 0) throw new Error('岗位不存在');
  jobs[index] = { ...jobs[index], ...job, updatedAt: Date.now() };
  write(KEYS.jobs, jobs);
}

// ---- 技能 ----
export function listSkills() {
  return read(KEYS.skills, []).map(skill => ({ ...skill, level: Math.min(4, Math.max(1, Number(skill.level) || 1)) }));
}

export function saveSkills(skills) {
  const list = (skills || []).map((s) => ({ name: s.name || '', level: Number(s.level) || 1, evidence: s.evidence || '' }));
  write(KEYS.skills, list);
  return list;
}

// ---- 简历 ----
export function getResume() {
  return read(KEYS.resume, null);
}

export function saveResume(resume) {
  write(KEYS.resume, resume);
  return resume;
}

// ---- 面试记录 ----
export function listInterviews() {
  return read(KEYS.interviews, []);
}

export function addInterview(record) {
  const list = listInterviews();
  list.unshift({ ...record, _id: genId(), createdAt: Date.now() });
  write(KEYS.interviews, list);
  return list;
}
