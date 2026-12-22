'use client';

import { useEffect, useState } from 'react';
import { api, showToast } from '@/lib/api';
import { listJobs, listSkills, getUser, exportResumeCollection } from '@/lib/store';

export default function MatchPage() {
  const [loading, setLoading] = useState(true);
  const [results, setResults] = useState([]);
  const [selected, setSelected] = useState(null);
  const [path, setPath] = useState([]);
  const [pathLoading, setPathLoading] = useState(false);

  useEffect(() => {
    run();
  }, []);

  function run() {
    setLoading(true);
    const skills = listSkills();
    const jobs = listJobs();
    api('match', { studentSkills: skills, jobs })
      .then((res) => setResults(res.results || []))
      .catch((e) => showToast(e.message))
      .finally(() => setLoading(false));
  }

  async function detail(job) {
    setSelected(job);
    setPath([]);
    setPathLoading(true);
    try {
      const skills = listSkills();
      const res = await api('match', { studentSkills: skills, jobs: [job], genPath: true });
      setPath(res.path || []);
    } catch (e) {
      showToast(e.message);
    } finally {
      setPathLoading(false);
    }
  }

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

  if (loading) return <div className="page muted">匹配计算中...</div>;

  if (results.length === 0) {
    return (
      <div className="page">
        <div className="page-title">人岗匹配</div>
        <div className="card" style={{ textAlign: 'center', padding: '32px 16px' }}>
          <div style={{ fontSize: 40 }}>🤝</div>
          <div className="subtitle" style={{ marginTop: 12 }}>
            暂无岗位数据，请先在「岗位录入」添加岗位，并完成「技能自评」
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="row-between">
        <div className="page-title" style={{ margin: 0 }}>人岗匹配</div>
        <button className="btn btn-ghost btn-sm" onClick={exportResume}>
          导出简历
        </button>
      </div>

      <div className="subtitle">按匹配度排序，点击查看差距分析</div>

      {results.map((job) => (
        <div key={job.jobId} className="card" onClick={() => detail(job)} style={{ cursor: 'pointer' }}>
          <div className="row-between">
            <div>
              <div style={{ fontWeight: 700 }}>{job.title}</div>
              <div className="muted" style={{ fontSize: 13 }}>{job.company}</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 22, fontWeight: 800, color: scoreColor(job.score) }}>{job.score}%</div>
              <div className="muted" style={{ fontSize: 11 }}>匹配度</div>
            </div>
          </div>
          <div style={{ marginTop: 8, fontSize: 13 }}>
            <span className="skill-tag">已匹配 {job.matchedSkills.length}</span>
            <span className="skill-tag" style={{ background: '#fff1f0', color: 'var(--danger)' }}>
              待补齐 {job.gapSkills.length}
            </span>
          </div>
        </div>
      ))}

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

            {selected.gapSkills.length > 0 && (
              <div className="field">
                <label className="field-label">待补齐技能</label>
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
