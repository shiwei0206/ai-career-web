'use client';

import { Upload, ArrowUpRight, MapPin, ChevronRight } from 'lucide-react';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, showToast } from '@/lib/api';
import { pathKey, listTargets, listSkills, exportResumeCollection } from '@/lib/store';

const pendingPaths = new Map();

function loadPath(jobId, targets, enabled) {
  const key = pathKey(jobId);
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved) && saved.length) return saved;
  } catch {
    console.warn("无法读取本地提升路径");
  }
  if (!enabled) return [];
  if (!pendingPaths.has(key)) {
    const request = api('match', { studentSkills: listSkills(), targets, jobId, genPath: true })
      .then(({ path }) => {
        if (!Array.isArray(path) || !path.length) return [];
        try {
          localStorage.setItem(key, JSON.stringify(path));
        } catch {
          showToast('浏览器存储空间不足，未能缓存提升路径');
        }
        return path;
      })
      .finally(() => pendingPaths.delete(key));
    pendingPaths.set(key, request);
  }
  return pendingPaths.get(key);
}

export default function MatchPage() {
  const [loading, setLoading] = useState(true);
  const [results, setResults] = useState([]);
  const [selected, setSelected] = useState(null);
  const [path, setPath] = useState([]);
  const [pathLoading, setPathLoading] = useState(false);

  const [enabled, setEnabled] = useState(false);
  const [targets, setTargets] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const saved = listTargets();
    setTargets(saved);
    const jobId = new URLSearchParams(window.location.search).get('job');
    api('match', { studentSkills: listSkills(), targets: saved })
      .then(res => {
        setEnabled(res.canGeneratePath !== false);
        setResults(res.results);
        const added = res.results.find(job => job.jobId === jobId);
        if (added) setSelected(added);
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selected) return;
    let active = true;
    const result = loadPath(selected.jobId, targets, enabled);
    if (Array.isArray(result)) {
      setPath(result);
      setPathLoading(false);
      return;
    }
    setPath([]);
    setPathLoading(true);
    result.then(steps => { if (active) setPath(steps); })
      .catch(err => { if (active) showToast(err.message); })
      .finally(() => { if (active) setPathLoading(false); });
    return () => { active = false; };
  }, [selected, targets, enabled]);

  function closeDetail() {
    setSelected(null);
    setPath([]);
  }

  function scoreColor(score) {
    if (score >= 70) return 'var(--success)';
    if (score >= 40) return 'var(--primary)';
    return 'var(--danger)';
  }

  // 单机模式：导出自己的简历为 HTML 并下载
  function exportResume() {
    const list = exportResumeCollection();
    if (list.length === 0) {
      showToast('请先生成简历');
      return;
    }
    const html = buildHtml(list);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '我的简历.html';
    a.click();
    URL.revokeObjectURL(url);
    showToast('已导出简历');
  }

  return (
    <div className="page matching">
      <header className="row-between field">
        <h1 className="page-title">人岗匹配</h1>
        <Link className="btn btn-primary" href="/match/import"><Upload size={18}/>导入</Link>
      </header>
      <Link href="/profile" className="intent">
        <div>
          <span>我的求职意向</span>
          <strong>{targets.length ? targets.map(item => item.title).join('、') : '设置意向，查看匹配度'}</strong>
        </div>
        <ArrowUpRight size={21}/>
      </Link>
      <div className="row-between listing">
        <h2>企业岗位 <span>{results.length}</span></h2>
        <Link href="/skill">技能自评 <ChevronRight size={15}/></Link>
      </div>
      <p className="subtitle">{targets.length ? '按最佳意向匹配度排序，点击查看评分依据。' : '可先浏览招聘需求，填写求职意向后再排序。'}</p>
      {loading && <p role="status">正在加载岗位…</p>}
      {error && <p role="alert">{error}</p>}
      {results.map(job => (
        <button key={job.jobId} className="card vacancy" onClick={() => setSelected(job)}>
          <span className="row-between">
            <strong>{job.title}</strong>
            {job.score !== null ? <strong className="score" style={{ color: scoreColor(job.score) }}>{job.score}%</strong> : <ChevronRight size={18}/>}
          </span>
          <span className="employer">{job.company}{job.demo && <small>示例</small>}</span>
          <span className="location"><MapPin size={15}/>{job.city || '地点待定'}<b>{job.salary || '薪资面议'}</b></span>
          <span className="skill-tags">{job.skills.map(skill => <span className="skill-tag" key={skill.name}>{skill.name}</span>)}</span>
        </button>
      ))}
      <button className="btn btn-ghost btn-block" onClick={exportResume}>导出我的简历</button>
      {selected && (
        <div className="modal-mask" onClick={closeDetail}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="row-between">
              <div style={{ fontWeight: 700, fontSize: 17 }}>{selected.title}</div>
              <button className="btn btn-ghost btn-sm" onClick={closeDetail}>
                关闭
              </button>
            </div>
            <div className="muted" style={{ fontSize: 13, marginBottom: 12 }}>{selected.company}</div>

            <p className="field">{[selected.city, selected.salary].filter(Boolean).join(' · ')}</p>
            <p className="field description">{selected.jd}</p>
            {selected.parts ? <section className="breakdown field">
              <strong>{selected.target} · 匹配度 {selected.score}%</strong>
              {selected.parts.map(part => <div className="row-between" key={part.label}>
                <span>{part.label}（权重 {part.weight}）</span><b>{part.value}%</b>
              </div>)}
              <p className="muted">岗位按名称相似度计算。城市、薪资范围和技能仅在双方均有可比较数据时计入，按实际权重折算。</p>
            </section> : <Link href="/profile" className="btn btn-ghost field">填写意向后查看匹配度</Link>}
            {selected.matchedSkills.length > 0 && <p className="field">已匹配技能 · {selected.matchedSkills.map(item => item.name).join('、')}</p>}
            {selected.gapSkills.length > 0 && (
              <div className="field">
                <label className="field-label">尚未在自评中匹配的技能</label>
                <div className="skill-tags">
                  {selected.gapSkills.map((s, i) => (
                    <span key={i} className="skill-tag" style={{ background: '#fff1f0', color: 'var(--danger)' }}>
                      {s.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {pathLoading ? (
              <div className="muted">生成提升路径中...</div>
            ) : path.length > 0 ? (
              <div className="field">
                <label className="field-label">提升路径</label>
                {path.map((p, i) => (
                  <div key={i} style={{ marginBottom: 10 }}>
                    <div style={{ fontWeight: 600 }}>
                      {i + 1}. {p.step}
                    </div>
                    <div className="muted" style={{ fontSize: 13 }}>原因：{p.why}</div>
                    <div className="muted" style={{ fontSize: 13 }}>资源：{p.resource}</div>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}

// 生成简历 HTML（等价 exportResume 云函数，单机版只含自己）
function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderResume(user, resume) {
  const r = resume || {};
  const skills = (r.skills || []).map((s) => `<span class="tag">${esc(s.name)}（${esc(s.level)}）</span>`).join('');
  const exps = (r.experience || [])
    .map((e) => {
      const pts = (e.points || []).map((p) => `<li>${esc(p)}</li>`).join('');
      return `<div class="exp"><div class="exp-t">${esc(e.title)} <span class="role">${esc(e.role)}</span></div><ul>${pts}</ul></div>`;
    })
    .join('');
  return `<section class="resume">
    <header><div class="name">${esc(user.name || '未命名')}</div>
    <div class="meta">${esc(user.school || '')} · ${esc(user.grade || '')}</div></header>
    <div class="sec"><div class="sec-t">个人总结</div><p>${esc(r.summary || '')}</p></div>
    ${skills ? `<div class="sec"><div class="sec-t">技能清单</div><div class="skills">${skills}</div></div>` : ''}
    ${exps ? `<div class="sec"><div class="sec-t">项目经历</div>${exps}</div>` : ''}
    ${r.selfEval ? `<div class="sec"><div class="sec-t">自我评价</div><p>${esc(r.selfEval)}</p></div>` : ''}
  </section>`;
}

function buildHtml(list) {
  const body = list.map((m) => renderResume(m.user, m.resume)).join('');
  return `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"><title>简历</title>
<style>
body{font-family:"Microsoft YaHei",sans-serif;max-width:800px;margin:24px auto;color:#1f2329;background:#f5f6fa}
.resume{background:#fff;border-radius:8px;padding:24px;margin:16px 0;box-shadow:0 2px 8px rgba(0,0,0,.06);page-break-after:always}
.name{font-size:22px;font-weight:700}.meta{color:#6b7280;font-size:13px;margin-top:4px}
.sec{margin-top:16px}.sec-t{color:#2f6bff;font-weight:700;border-left:3px solid #2f6bff;padding-left:8px;margin-bottom:8px}
p{margin:4px 0;line-height:1.7}
.skills .tag{display:inline-block;background:#eef2ff;color:#2f6bff;border-radius:999px;padding:2px 10px;font-size:12px;margin:2px 6px 2px 0}
.exp-t{font-weight:700}.role{color:#6b7280;font-weight:400;font-size:13px;margin-left:8px}
ul{margin:4px 0;padding-left:20px}li{line-height:1.7}
</style></head><body>${body}</body></html>`;
}
