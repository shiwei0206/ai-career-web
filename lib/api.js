'use client';

// 前端统一请求封装：调用 /api/* 路由，返回 JSON
export async function api(name, data = {}) {
  let res;
  try {
    res = await fetch(`/api/${name}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
  } catch (e) {
    throw new Error('网络错误，请检查网络连接');
  }

  let json;
  try {
    json = await res.json();
  } catch (e) {
    throw new Error('服务响应异常');
  }

  if (!res.ok || !json || json.ok === false) {
    throw new Error(json?.msg || '请求失败');
  }
  return json;
}

// 简单 toast：受控显示
export function showToast(msg) {
  if (typeof window === 'undefined') return;
  const old = document.querySelector('.toast');
  if (old) old.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2000);
}
