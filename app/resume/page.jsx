'use client';

import { useEffect, useState } from 'react';
import { api, showToast } from '@/lib/api';
import { getUser, listSkills, getResume, saveResume } from '@/lib/store';

export default function ResumePage() {
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [resume, setResume] = useState(null);
  const [edit, setEdit] = useState({ summary: '', selfEval: '' });

  useEffect(() => {
    const r = getResume();
    if (r) {
      setResume(r);
      setEdit({ summary: r.summary || '', selfEval: r.selfEval || '' });
    }
    setLoading(false);
  }, []);

  async function generate() {
    const user = getUser() || {};
    const skills = listSkills();
    setGenerating(true);
    showToast('AI 生成中...');
    try {
      const basic = {
        name: user.name || '',
        school: user.school || '',
        major: user.grade || '',
        targetJob: ''
      };
      const res = await api('gen-resume', { basic, skills, projects: [] });
      setResume(res.resume);
      setEdit({ summary: res.resume.summary || '', selfEval: res.resume.selfEval || '' });
      showToast('生成成功，可编辑');
    } catch (e) {
      showToast(e.message);
    } finally {
      setGenerating(false);
    }
  }

  function onPoint(ei, pi, value) {
    setResume((r) => {
      const next = { ...r, experience: r.experience.map((exp, i) => (i === ei ? { ...exp, points: exp.points.map((p, j) => (j === pi ? value : p)) } : exp)) };
      return next;
    });
  }

  function save() {
    const payload = { ...resume, summary: edit.summary, selfEval: edit.selfEval };
    saveResume(payload);
    setResume(payload);
    showToast('已保存');
  }

  if (loading) return <div className="page muted">加载中...</div>;

  if (!resume) {
    return (
      <div className="page">
        <div className="page-title">AI 简历</div>
        <div className="card" style={{ textAlign: 'center', padding: '32px 16px' }}>
          <div style={{ fontSize: 40 }}>📄</div>
          <div className="subtitle" style={{ marginTop: 12 }}>
            根据你的个人信息与技能自评，AI 一键生成简历，支持可视化编辑
          </div>
          <button className="btn btn-primary btn-block" onClick={generate} disabled={generating}>
            {generating ? '生成中...' : '生成我的简历'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="row-between">
        <div className="page-title" style={{ margin: 0 }}>AI 简历</div>
        <button className="btn btn-ghost btn-sm" onClick={generate} disabled={generating}>
          {generating ? '生成中...' : '重新生成'}
        </button>
      </div>

      {/* 简历预览 */}
      <div className="card resume-card">
        <div className="resume-name">{resume.name || '未命名'}</div>
        {resume.contact ? <div className="resume-meta">{resume.contact}</div> : null}

        <div className="resume-sec">
          <div className="resume-sec-t">个人总结</div>
          {edit.summary ? <p>{edit.summary}</p> : <p className="muted">点击下方编辑补充</p>}
        </div>

        {resume.skills && resume.skills.length > 0 && (
          <div className="resume-sec">
            <div className="resume-sec-t">技能清单</div>
            <div className="skill-tags">
              {resume.skills.map((s, i) => (
                <span key={i} className="skill-tag">
                  {s.name}（{s.level}）
                </span>
              ))}
            </div>
          </div>
        )}

        {resume.experience && resume.experience.length > 0 && (
          <div className="resume-sec">
            <div className="resume-sec-t">项目经历</div>
            {resume.experience.map((e, ei) => (
              <div key={ei} className="resume-exp">
                <div style={{ fontWeight: 700 }}>
                  {e.title} <span className="muted" style={{ fontWeight: 400 }}>{e.role}</span>
                </div>
                <ul>
                  {(e.points || []).map((p, pi) => (
                    <li key={pi}>{p}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        {edit.selfEval && (
          <div className="resume-sec">
            <div className="resume-sec-t">自我评价</div>
            <p>{edit.selfEval}</p>
          </div>
        )}
      </div>

      {/* 编辑区 */}
      <div className="card">
        <div className="subtitle">编辑简历（保存后生效）</div>
        <div className="field">
          <label className="field-label">个人总结</label>
          <textarea className="textarea" value={edit.summary} onChange={(e) => setEdit((ed) => ({ ...ed, summary: e.target.value }))} />
        </div>
        <div className="field">
          <label className="field-label">自我评价</label>
          <textarea className="textarea" value={edit.selfEval} onChange={(e) => setEdit((ed) => ({ ...ed, selfEval: e.target.value }))} />
        </div>

        {resume.experience && resume.experience.length > 0 && (
          <div className="field">
            <label className="field-label">项目经历要点</label>
            {resume.experience.map((e, ei) =>
              (e.points || []).map((p, pi) => (
                <input
                  key={`${ei}-${pi}`}
                  className="input"
                  style={{ marginBottom: 8 }}
                  value={p}
                  onChange={(ev) => onPoint(ei, pi, ev.target.value)}
                />
              ))
            )}
          </div>
        )}

        <button className="btn btn-primary btn-block" onClick={save}>
          保存简历
        </button>
      </div>
    </div>
  );
}
