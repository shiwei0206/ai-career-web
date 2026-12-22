'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Pencil, Plus, Check } from 'lucide-react';
import { getUser, saveUser, listTargets, addTarget, updateTarget, listInterviews } from '@/lib/store';
import { api, showToast } from '@/lib/api';

import { roles } from '@/lib/demands';
const basic = [
  ['name', '姓名', '请输入姓名'],
  ['school', '学校', '请输入学校'],
  ['grade', '年级 / 专业', '如：大三 · 人工智能']
];
const target = [
  ['title', '期望岗位', '如：前端开发工程师'],
  ['city', '期望城市', '留空表示不限'],
  ['salary', '期望薪资', '如：10–15K']
];

function Editor({ fields, initial, onSave, onCancel, account, submitLabel }) {
  const [draft, setDraft] = useState(initial || {});
  const [error, setError] = useState('');

  function submit(event) {
    event.preventDefault();
    const record = { ...draft };
    for (const [key, label] of fields) {
      record[key] = (draft[key] || '').trim();
      if (['name', 'title'].includes(key) && !record[key]) {
        setError('请填写' + label);
        return;
      }
    }
    try {
      onSave(record);
    } catch {
      setError('保存失败，请检查浏览器存储或刷新后重试');
    }
  }

  return (
    <form onSubmit={submit}>
      {fields === basic && !account && (
        <div className="field">
          <span className="field-label">身份角色</span>
          <div className="chips">
            {Object.entries(roles).map(([value, label]) => (
              <button type="button" key={value} aria-pressed={draft.role === value}
                className={draft.role === value ? 'chip active' : 'chip'}
                onClick={() => setDraft({ ...draft, role: value })}>{label}</button>
            ))}
          </div>
        </div>
      )}
      {fields.map(([key, label, placeholder]) => {

        const required = ['name', 'title'].includes(key);
        return (
          <label key={key} className="field">
            <span className="field-label">{label}{required && ' *'}</span>
            <input className="input" name={key} required={required}
              placeholder={placeholder} value={draft[key] || ''}
              onChange={event => setDraft({ ...draft, [key]: event.target.value })}/>
          </label>
        );
      })}
      {error && <p role="alert">{error}</p>}
      <div className="row">
        {onCancel && <button type="button" className="btn btn-ghost" onClick={onCancel}>取消</button>}
        <button className="btn btn-primary grow">{submitLabel}</button>
      </div>
    </form>
  );
}

function Summary({ record, fields, edit }) {
  const heading = record[fields[0][0]];
  return (
    <article className="summary">
      <div className="row-between">
        <strong>{heading}</strong>
        {edit && <button className="pencil" aria-label={'编辑' + heading} onClick={edit}><Pencil size={17}/></button>}
      </div>
      <dl>
        {record.role && <><dt>身份</dt><dd>{roles[record.role]}</dd></>}
        {fields.slice(1).map(([key, label]) => record[key] && (
          <div key={key}><dt>{label}</dt><dd>{record[key]}</dd></div>
        ))}
      </dl>
      {record.company && <p className="subtitle">原目标企业 · {record.company}</p>}
      {record.jd && <details className="field"><summary>原岗位描述</summary>{record.jd}</details>}
    </article>
  );
}

export default function Profile({ account }) {
  const [user, setUser] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [editing, setEditing] = useState(false);
  const [jobDraft, setJobDraft] = useState(null);
  const [interviews, setInterviews] = useState(0);
  const jobSection = useRef(null);

  useEffect(() => {
    const profile = getUser();
    const saved = listTargets();
    setUser(profile);
    setJobs(saved);
    setEditing(!profile?.name || !roles[profile.role]);
    if (!saved.length) setJobDraft({});
    setInterviews(listInterviews().length);
  }, []);

  function saveBasic(data) {
    setUser(saveUser({ ...data, role: account?.role || data.role }));
    setEditing(false);
    if (!user?.name && !jobs.length) {
      requestAnimationFrame(() => jobSection.current?.querySelector('input')?.focus());
    }
  }

  function saveTarget(data) {
    if (data._id) updateTarget(data);
    else addTarget({ ...data, skills: data.skills || [] });
    setJobs(listTargets());
    setJobDraft(null);
    requestAnimationFrame(() => jobSection.current?.scrollIntoView({ block: 'start' }));
  }

  function step(number, label, complete) {
    return <h2><b>{complete ? <Check size={16}/> : number}</b>{label}{complete && <small>已保存</small>}</h2>;
  }

  return (
    <div className="page profile">
      <div className="row-between field">
        <h1 className="page-title">个人中心</h1>
        {account ? <button className="btn btn-ghost" onClick={async () => {
          try {
            await api('account', { action: 'logout' });
            window.location.assign('/profile');
          } catch (err) { showToast(err.message); }
        }}>退出登录</button> : <Link className="btn btn-primary" href="/account">注册 / 登录</Link>}
      </div>
      <p className="subtitle">{account ? roles[account.role] + ' · ' + account.login : '当前为访客，注册或登录后可向共享岗位库导入企业需求。'}</p>
      <section className="card">
        {step(1, '个人资料', user?.name)}
        {editing ? <Editor fields={basic} account={account} initial={{ ...user, role: account?.role || (roles[user?.role] ? user.role : 'student') }}
          onCancel={user?.name ? () => setEditing(false) : null} onSave={saveBasic}
          submitLabel={user?.name || jobs.length ? '保存资料' : '保存并填写求职意向'}/>
          : user && <Summary record={user} fields={basic} edit={() => setEditing(true)}/>}
      </section>
      <section className="card" ref={jobSection}>
        {step(2, '求职意向', jobs.length > 0)}
        <p className="subtitle">仅用于个人匹配。企业招聘需求请到<Link href="/match/import">匹配 → 导入</Link>。</p>
        {!user?.name && <p className="muted">保存个人资料后，即可填写求职意向。</p>}
        {(user?.name || jobDraft?._id) && jobDraft && <Editor fields={target} initial={jobDraft} onSave={saveTarget}
          onCancel={jobs.length ? () => setJobDraft(null) : null} submitLabel="保存求职意向"/>}
        {jobs.map(job => jobDraft?._id !== job._id && (
          <Summary key={job._id} fields={target} record={job} edit={jobDraft ? null : () => {
            setJobDraft(job);
            jobSection.current.scrollIntoView({ block: 'start' });
          }}/>
        ))}
        {user?.name && !jobDraft && <button className="btn btn-ghost btn-block" onClick={() => {
          setJobDraft({});
          jobSection.current.scrollIntoView({ block: 'start' });
        }}><Plus size={17}/>添加求职意向</button>}
      </section>
      {user?.name && jobs.length > 0 && !jobDraft && <Link className="btn btn-primary btn-block field" href="/match">查看匹配岗位 <ArrowRight size={17}/></Link>}
      <div className="card row-between"><span>我的模拟面试记录</span><span className="muted">{interviews} 次</span></div>
    </div>
  );
}
