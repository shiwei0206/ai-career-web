function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderResume(user, resume) {
  const r = resume || {};
  const skills = (r.skills || []).map((s) => `<span class="tag">${esc(s.name)}（${esc(s.level)}）</span>`).join('');
  const exps = (r.experience || [])
    .map((e) => {
      const pts = (e.points || []).map((p) => `<li>${esc(p)}</li>`).join('');
      return `<div class="exp"><div class="exp-t">${esc(e.title)} <span class="role">${esc(e.role)}</span></div><ul>${pts}</ul></div>`;
    })
    .join('');
  return `<section class="resume">
    <header><div class="name">${esc(user.name || '未命名')}</div>
    <div class="meta">${esc(user.school || '')} · ${esc(user.grade || '')}</div></header>
    <div class="sec"><div class="sec-t">个人总结</div><p>${esc(r.summary || '')}</p></div>
    ${skills ? `<div class="sec"><div class="sec-t">技能清单</div><div class="skills">${skills}</div></div>` : ''}
    ${exps ? `<div class="sec"><div class="sec-t">项目经历</div>${exps}</div>` : ''}
    ${r.selfEval ? `<div class="sec"><div class="sec-t">自我评价</div><p>${esc(r.selfEval)}</p></div>` : ''}
  </section>`;
}

export function buildResumeHtml(user, resume) {
  const body = renderResume(user, resume);
  return `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"><title>简历</title>
<style>
body{font-family:"Microsoft YaHei",sans-serif;max-width:800px;margin:24px auto;color:#1f2329;background:#f5f6fa}
.resume{background:#fff;border-radius:8px;padding:24px;margin:16px 0;box-shadow:0 2px 8px rgba(0,0,0,.06);page-break-after:always}
.name{font-size:22px;font-weight:700}.meta{color:#6b7280;font-size:13px;margin-top:4px}
.sec{margin-top:16px}.sec-t{color:#2f6bff;font-weight:700;border-left:3px solid #2f6bff;padding-left:8px;margin-bottom:8px}
p{margin:4px 0;line-height:1.7}
.skills .tag{display:inline-block;background:#eef2ff;color:#2f6bff;border-radius:999px;padding:2px 10px;font-size:12px;margin:2px 6px 2px 0}
.exp-t{font-weight:700}.role{color:#6b7280;font-weight:400;font-size:13px;margin-left:8px}
ul{margin:4px 0;padding-left:20px}li{line-height:1.7}
</style></head><body>${body}</body></html>`;
}
