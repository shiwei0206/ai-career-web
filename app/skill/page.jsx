'use client';

import { useEffect, useState } from 'react';
import { Pencil } from 'lucide-react';
import { listSkills, saveSkills } from '@/lib/store';
import { showToast } from '@/lib/api';

const levels = ['了解', '掌握', '熟练', '精通'];

export default function SkillPage() {
  const [skills, setSkills] = useState([]);
  const [newSkill, setNewSkill] = useState('');
  const [saved, setSaved] = useState(null);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    const initial = listSkills();
    setSaved(initial);
    setSkills(initial);
    setEditing(initial.length === 0);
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
    try {
      const records = saveSkills(skills);
      setSaved(records);
      setSkills(records);
      setNewSkill('');
      setEditing(!records.length);
      showToast('已保存');
    } catch {
      showToast('保存失败，请检查浏览器存储');
    }
  }

  if (!saved) return <div className="page muted">加载中…</div>;

  if (!editing) return (
    <div className="page">
      <div className="row-between field">
        <h1 className="page-title">技能自评</h1>
        <button className="btn btn-ghost" onClick={() => setEditing(true)}><Pencil size={16}/>编辑技能</button>
      </div>
      {saved.map((skill, index) => (
        <article className="card" key={index}>
          <div className="row-between">
            <strong>{skill.name}</strong>
            <span className="skill-tag">{levels[skill.level - 1]}</span>
          </div>
          {skill.evidence && <p className="muted">{skill.evidence}</p>}
        </article>
      ))}
    </div>
  );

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
          <button className="btn btn-primary" style={{ flexShrink: 0 }} onClick={add}>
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
              <div className="chips skill-levels">
                {levels.map((label, index) => (
                  <button
                    key={label}
                    aria-pressed={s.level === index + 1}
                    type="button"
                    className={`chip${s.level === index + 1 ? ' active' : ''}`}
                    onClick={() => onLevel(idx, index + 1)}
                  >
                    {label}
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

      {(skills.length > 0 || saved.length > 0) && (
        <div className="row">
          {saved.length > 0 && <button className="btn btn-ghost" onClick={() => {
            setSkills(saved);
            setNewSkill('');
            setEditing(false);
          }}>取消</button>}
          <button className="btn btn-primary grow" onClick={save}>保存技能</button>
        </div>
      )}
    </div>
  );
}
