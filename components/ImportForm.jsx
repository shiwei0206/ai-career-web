'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowLeft, Layers, Plus, Upload } from 'lucide-react';
import { batch, roles } from '@/lib/demands';
import { api } from '@/lib/api';

const fields = [
  ['company', '企业名称', '请输入招聘企业全称', true],
  ['title', '岗位名称', '如：前端开发工程师', true],
  ['city', '工作城市', '如：杭州'],
  ['salary', '月薪范围', '如：10–15K'],
  ['jd', '岗位描述（JD）', '粘贴岗位职责和任职要求', true],
  ['keywords', '要求技能', '如：React、JavaScript、CSS']
];

export default function ImportForm({ account, canAnalyze }) {
  const [multiple, setMultiple] = useState(false);
  const [draft, setDraft] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(null);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      setSaved(await api('demands', multiple ? { batch: true } : draft));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function extract() {
    setBusy(true);
    try {
      const result = await api('analyze-job', { jd: draft.jd });
      setDraft({ ...draft, keywords: result.skills.map(skill => skill.name).join('、') });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page profile">
      <Link href="/match" className="btn btn-ghost"><ArrowLeft size={17}/>返回匹配</Link>
      <h1 className="page-title">导入企业人才需求</h1>
      <p className="subtitle">老师、在校生和已毕业校友均可录入。岗位将对所有人可见，请勿填写私人联系方式。</p>
      {!account && <Link className="btn btn-primary btn-block field" href="/account?from=import">注册或登录后导入</Link>}
      {account && <p className="subtitle">录入人 · {account.login}（{roles[account.role]}）</p>}
      {saved ? (
        <section className="card">
          <h2>{saved.count ? '已导入 ' + saved.count + ' 条企业需求' : '这批岗位已在库中，无需重复导入'}</h2>
          {!multiple && <p className="field">{draft.company} · {draft.title}</p>}
          <Link className="btn btn-primary btn-block" href={saved.id ? '/match?job=' + saved.id : '/match'}>查看岗位与匹配结果</Link>
          <button className="btn btn-ghost btn-block" onClick={() => {
            setSaved(null);
            if (!multiple) setDraft({});
          }}>继续导入</button>
        </section>
      ) : (
        <form onSubmit={submit}>
          <div className="switcher field">
            <button type="button" disabled={busy} aria-pressed={!multiple} onClick={() => { setMultiple(false); setError(''); }}><Plus size={17}/>单条录入</button>
            <button type="button" disabled={busy} aria-pressed={multiple} onClick={() => { setMultiple(true); setError(''); }}><Layers size={17}/>批量导入</button>
          </div>
          <div className="card">
            {multiple ? <>
              <h2>校园招聘示例 · {batch.length} 条</h2>
              <p className="subtitle">演示使用固定清单，已在库的岗位会自动跳过。</p>
              {batch.map(job => <div className="field" key={job._id}><strong>{job.title}</strong>
                <p className="muted">{job.company} · {job.city} · {job.salary}</p></div>)}
            </> : fields.map(([key, label, placeholder, required]) => {
              const Field = key === 'jd' ? 'textarea' : 'input';
              return <label className="field" key={key}>
                <span className="field-label">{label}{required && ' *'}</span>
                <Field name={key} value={draft[key] || ''} placeholder={placeholder} required={required}
                  disabled={busy || !account} maxLength={key === 'jd' ? 8000 : 200}
                  className={key === 'jd' ? 'textarea' : 'input'}
                  onChange={event => setDraft({ ...draft, [key]: event.target.value })}/>
              </label>;
            })}
            {account && !multiple && canAnalyze && <button type="button" className="btn btn-ghost field" onClick={extract} disabled={!draft.jd || busy}>从描述提取技能</button>}
            {error && <p role="alert">{error}</p>}
            {account ? <button className="btn btn-primary btn-block" disabled={busy}><Upload size={18}/>{busy ? '处理中…' : multiple ? '导入示例清单' : '保存到企业岗位库'}</button>
              : null}
          </div>
        </form>
      )}
    </div>
  );
}
