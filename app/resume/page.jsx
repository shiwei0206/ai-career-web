'use client';

import { FileText, Pencil } from 'lucide-react';

import { useEffect, useState } from 'react';
import { api, showToast } from '@/lib/api';
import { getUser, listTargets, listSkills, getResume, saveResume } from '@/lib/store';

export default function ResumePage() {
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [resume, setResume] = useState(null);
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(null);

  useEffect(() => {
    const r = getResume();
    if (r) {
      setResume(r);
      setSaved(r);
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
        targetJob: listTargets().map(target => target.title).join('、')
      };
      const res = await api('gen-resume', { basic, skills, projects: [] });
      setResume(res.resume);
      setEditing(true);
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
    try {
      saveResume(resume);
      setSaved(resume);
      setEditing(false);
      showToast('已保存');
    } catch {
      showToast('保存失败，请检查浏览器存储');
    }
  }

  if (loading) return <div className="page muted">加载中...</div>;

  if (!resume) {
    return (
      <div className="page">
        <div className="page-title">我的简历</div>
        <div className="card" style={{ textAlign: 'center', padding: '32px 16px' }}>
          <FileText size={38} color="var(--primary)" aria-hidden="true" />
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
      <div className="row-between field">
        <h1 className="page-title">{editing ? '编辑简历' : '我的简历'}</h1>
        {editing ? (
          <button className="btn btn-ghost" onClick={generate} disabled={generating}>
            {generating ? '生成中...' : '重新生成'}
          </button>
        ) : (
          <button className="btn btn-ghost" onClick={() => setEditing(true)}><Pencil size={16}/>编辑简历</button>
        )}
      </div>

      {!editing ? (
        <div className="card resume-card">
          <div className="resume-name">{resume.name || '未命名'}</div>
          {resume.contact ? <div className="resume-meta">{resume.contact}</div> : null}

          {resume.summary && (
            <div className="resume-sec">
              <div className="resume-sec-t">个人总结</div>
              <p>{resume.summary}</p>
            </div>
          )}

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

          {resume.selfEval && (
            <div className="resume-sec">
              <div className="resume-sec-t">自我评价</div>
              <p>{resume.selfEval}</p>
            </div>
          )}
        </div>

      ) : (
        <div className="card">
          <div className="subtitle">{resume.name || '未命名'} · 保存后生效</div>
          {!!resume.skills?.length && (
            <div className="skill-tags field">
              {resume.skills.map((skill, index) => (
                <span className="skill-tag" key={index}>{skill.name}（{skill.level}）</span>
              ))}
            </div>
          )}
          <div className="field">
            <label className="field-label">个人总结</label>
            <textarea className="textarea" aria-label="个人总结" value={resume.summary || ''} onChange={(e) => setResume(current => ({ ...current, summary: e.target.value }))} />
          </div>
          <div className="field">
            <label className="field-label">自我评价</label>
            <textarea className="textarea" aria-label="自我评价" value={resume.selfEval || ''} onChange={(e) => setResume(current => ({ ...current, selfEval: e.target.value }))} />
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

          <div className="row">
            {saved && <button className="btn btn-ghost" disabled={generating} onClick={() => {
              setResume(saved);
              setEditing(false);
            }}>取消</button>}
            <button className="btn btn-primary grow" onClick={save} disabled={generating}>保存简历</button>
          </div>
        </div>
      )}
    </div>
  );
}
