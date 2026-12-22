'use client';

import { useEffect, useState } from 'react';
import { getUser, saveUser, listInterviews } from '@/lib/store';
import { showToast } from '@/lib/api';

const ROLES = [
  { value: 'student', label: '在校学生' },
  { value: 'teacher', label: '老师' },
  { value: 'alumni', label: '已毕业校友' },
  { value: 'enterprise', label: '企业' }
];

export default function ProfilePage() {
  const [form, setForm] = useState({ role: 'student', name: '', school: '', grade: '' });
  const [saving, setSaving] = useState(false);
  const [interviewCount, setInterviewCount] = useState(0);

  useEffect(() => {
    const u = getUser();
    if (u) {
      setForm({
        role: u.role || 'student',
        name: u.name || '',
        school: u.school || '',
        grade: u.grade || ''
      });
    }
    setInterviewCount(listInterviews().length);
  }, []);

  function onInput(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  function onRole(value) {
    setForm((f) => ({ ...f, role: value }));
  }

  function save() {
    if (!form.name.trim()) {
      showToast('请填写姓名');
      return;
    }
    setSaving(true);
    saveUser(form);
    setSaving(false);
    showToast('保存成功');
  }

  return (
    <div className="page">
      <div className="page-title">个人中心</div>

      <div className="card">
        <div className="field">
          <label className="field-label">身份角色</label>
          <div className="chips">
            {ROLES.map((r) => (
              <button
                key={r.value}
                type="button"
                className={`chip${form.role === r.value ? ' active' : ''}`}
                onClick={() => onRole(r.value)}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <label className="field-label">姓名</label>
          <input className="input" name="name" value={form.name} onChange={onInput} placeholder="请输入姓名" />
        </div>
        <div className="field">
          <label className="field-label">学校</label>
          <input className="input" name="school" value={form.school} onChange={onInput} placeholder="请输入学校" />
        </div>
        <div className="field">
          <label className="field-label">年级 / 专业</label>
          <input className="input" name="grade" value={form.grade} onChange={onInput} placeholder="如：大三 · 人工智能" />
        </div>

        <button className="btn btn-primary btn-block" onClick={save} disabled={saving}>
          {saving ? '保存中...' : '保存资料'}
        </button>
      </div>

      <div className="card">
        <div className="row-between">
          <span>我的模拟面试记录</span>
          <span className="muted">{interviewCount} 次</span>
        </div>
      </div>
    </div>
  );
}
