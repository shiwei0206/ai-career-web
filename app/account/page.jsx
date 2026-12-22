'use client';

import { useState } from 'react';
import { roles } from '@/lib/demands';
import { api } from '@/lib/api';

export default function Account() {
  const [register, setRegister] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    try {
      await api('account', { ...data, action: register ? 'register' : 'login' });
      window.location.assign(new URLSearchParams(location.search).get('from') === 'import' ? '/match/import' : '/profile');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="page profile">
      <h1 className="page-title">{register ? '注册账号' : '登录职引'}</h1>
      <form className="card" onSubmit={submit}>
        {register && <label className="field">我的身份
          <select name="role" className="select">{Object.entries(roles).map(([key, label]) =>
            <option key={key} value={key}>{label}</option>)}</select>
        </label>}
        <label className="field">账号<input className="input" name="login" autoComplete="username" maxLength={64} required/></label>
        <label className="field">密码<input className="input" type="password" name="password" autoComplete={register ? 'new-password' : 'current-password'} minLength={8} maxLength={128} required placeholder="至少 8 位"/></label>
        <p className="subtitle">企业需求由所有账号共享。个人档案按账号保存在当前浏览器，访客数据独立保留。</p>
        {error && <p role="alert">{error}</p>}
        <button disabled={busy} className="btn btn-primary btn-block">{register ? '注册并登录' : '登录'}</button>
        <button type="button" className="btn btn-ghost btn-block" onClick={() => {
          setRegister(!register);
          setError('');
        }}>{register ? '已有账号，去登录' : '创建新账号'}</button>
      </form>
    </div>
  );
}
