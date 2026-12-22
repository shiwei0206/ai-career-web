'use client';

// 数据层：localStorage 单机实现。
// 如需真正的多用户共享 / 服务端存储，只需把本文件换成 Supabase / 后端 API 实现，
// 保持同样的函数签名，页面与 API 无需改动。

const PREFIX = 'ai-career:';
const KEYS = {
  uid: 'uid',
  user: 'user',
  jobs: 'jobs',
  skills: 'skills',
  resume: 'resume',
  interviews: 'interviews'
};

function read(key, fallback) {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch (e) {
    return fallback;
  }
}

function write(key, value) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch (e) {
    console.error('[store] write failed', key, e);
  }
}

function genId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

// ---- 设备 ID（等价原 openid 静默登录）----
export function getUid() {
  let uid = read(KEYS.uid, '');
  if (!uid) {
    uid = genId();
    write(KEYS.uid, uid);
  }
  return uid;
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

// ---- 岗位 ----
export function listJobs() {
  return read(KEYS.jobs, []);
}

export function addJob(job) {
  const jobs = listJobs();
  const record = { ...job, _id: genId(), createdAt: Date.now() };
  jobs.unshift(record);
  write(KEYS.jobs, jobs);
  return record;
}

// ---- 技能 ----
export function listSkills() {
  return read(KEYS.skills, []);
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

// ---- 批量导出：老师导出全班简历。
// 单机模式下只有本机一份数据，退化为「导出自己的简历」；
// 换成服务端存储后，这里应改为后端聚合所有学生。
export function exportResumeCollection() {
  const user = getUser();
  const resume = getResume();
  if (!resume) return [];
  return [{ user: user || { name: '未命名', school: '', grade: '' }, resume }];
}
