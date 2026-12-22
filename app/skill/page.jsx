'use client';

import { useEffect, useState } from 'react';
import { listSkills, saveSkills } from '@/lib/store';
import { showToast } from '@/lib/api';

const LEVELS = [1, 2, 3, 4, 5];
const LEVEL_LABELS = ['', '了解', '掌握', '熟练', '精通'];

export default function SkillPage() {
  const [skills, setSkills] = useState([]);
  const [newSkill, setNewSkill] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSkills(listSkills());
  }, []);

  function add() {
    const name = newSkill.trim();
    if (!name) return;
    setSkills((s) => [...s, { name, level: 3, evidence: '' }]);
    setNewSkill('');
  }

  function onLevel(idx, level) {
    setSkills((s) => s.map((it, i) => (i === idx ? { ...it, level } : it)));
  }

  function onEvidence(idx, value) {
    setSkills((s) => s.map((it, i) => (i === idx ? { ...it, evidence: value } : it)));
  }

  function remove(idx) {
    setSkills((s) => s.filter((_, i) => i !== idx));
  }

  function save() {
    setSaving(true);
    saveSkills(skills);
    setSaving(false);
    showToast('已保存');
  }

  return (
    <div className="page">
      <div className="page-title">技能自评</div>

      <div className="card">
        <div className="row">
          <input
            className="input grow"
            value={newSkill}
            onChange={(e) => setNewSkill(e.target.value)}
            placeholder="输入技能，如：Python / 机器学习"
            onKeyDown={(e) => e.key === 'Enter' && add()}
          />
          <button className="btn btn-primary" onClick={add}>
            添加
          </button>
        </div>
      </div>

      {skills.length === 0 ? (
        <div className="card" style={{ textAlign: 'center' }}>
          <div className="muted" style={{ marginBottom: 8 }}>还没有技能，先添加一项吧</div>
        </div>
      ) : (
        skills.map((s, idx) => (
          <div className="card" key={idx}>
            <div className="row-between" style={{ marginBottom: 8 }}>
              <span style={{ fontWeight: 700 }}>{s.name}</span>
              <button className="btn btn-ghost btn-sm" onClick={() => remove(idx)}>
                删除
              </button>
            </div>
            <div className="field">
              <label className="field-label">掌握程度</label>
              <div className="chips">
                {LEVELS.map((lv) => (
                  <button
                    key={lv}
                    type="button"
                    className={`chip${s.level === lv ? ' active' : ''}`}
                    onClick={() => onLevel(idx, lv)}
                  >
                    {LEVEL_LABELS[lv]}
                  </button>
                ))}
              </div>
            </div>
            <div className="field" style={{ marginBottom: 0 }}>
              <label className="field-label">掌握证据（可选）</label>
              <input
                className="input"
                value={s.evidence}
                onChange={(e) => onEvidence(idx, e.target.value)}
                placeholder="如：完成过一个图像分类项目"
              />
            </div>
          </div>
        ))
      )}

      {skills.length > 0 && (
        <button className="btn btn-primary btn-block" onClick={save} disabled={saving}>
          {saving ? '保存中...' : '保存技能'}
        </button>
      )}
    </div>
  );
}
