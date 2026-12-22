'use client';

import { useState } from 'react';
import { api, showToast } from '@/lib/api';
import { addJob } from '@/lib/store';

const EMPTY = { title: '', company: '', city: '', salary: '', jd: '' };

export default function JobPage() {
  const [form, setForm] = useState(EMPTY);
  const [skills, setSkills] = useState([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);

  function onInput(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  async function analyze() {
    if (!form.jd.trim()) {
      showToast('请先填写岗位描述');
      return;
    }
    setAnalyzing(true);
    try {
      const res = await api('analyze-job', { jd: form.jd });
      setSkills(res.skills || []);
      if (res.skills && res.skills.length > 0) showToast('分析完成');
      else showToast('未识别出技能，请完善描述');
    } catch (e) {
      showToast(e.message);
    } finally {
      setAnalyzing(false);
    }
  }

  function save() {
    if (!form.title.trim() || !form.company.trim()) {
      showToast('请填写岗位名称与企业');
      return;
    }
    setSaving(true);
    addJob({ ...form, skills });
    setSaving(false);
    showToast('岗位已录入');
    setForm(EMPTY);
    setSkills([]);
  }

  const catLabel = { 专业技能: '专业', 软技能: '软技能', 加分项: '加分' };

  return (
    <div className="page">
      <div className="page-title">岗位录入</div>

      <div className="card">
        <div className="field">
          <label className="field-label">岗位名称</label>
          <input className="input" name="title" value={form.title} onChange={onInput} placeholder="如：人工智能算法工程师" />
        </div>
        <div className="field">
          <label className="field-label">企业名称</label>
          <input className="input" name="company" value={form.company} onChange={onInput} placeholder="如：XX 科技" />
        </div>
        <div className="row">
          <div className="field grow">
            <label className="field-label">城市</label>
            <input className="input" name="city" value={form.city} onChange={onInput} placeholder="如：北京" />
          </div>
          <div className="field grow">
            <label className="field-label">薪资</label>
            <input className="input" name="salary" value={form.salary} onChange={onInput} placeholder="如：15-25K" />
          </div>
        </div>
        <div className="field">
          <label className="field-label">岗位描述 (JD)</label>
          <textarea className="textarea" name="jd" value={form.jd} onChange={onInput} placeholder="粘贴岗位职责与任职要求，AI 将自动抽取技能" />
        </div>

        <div className="row">
          <button className="btn btn-ghost grow" onClick={analyze} disabled={analyzing}>
            {analyzing ? '分析中...' : 'AI 分析技能'}
          </button>
          <button className="btn btn-primary grow" onClick={save} disabled={saving}>
            {saving ? '保存中...' : '保存岗位'}
          </button>
        </div>
      </div>

      {skills.length > 0 && (
        <div className="card">
          <div className="subtitle">AI 抽取技能（{skills.length}）</div>
          <div className="skill-tags">
            {skills.map((s, i) => (
              <span key={i} className="skill-tag">
                {s.name}
                <em className="skill-tag-meta">
                  {catLabel[s.category] || s.category}·权重{s.weight}
                </em>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
