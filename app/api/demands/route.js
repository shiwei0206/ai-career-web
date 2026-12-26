import { fail, readBody } from '@/lib/http';
import { randomUUID } from 'node:crypto';
import { readCommunity, saveCommunity, currentUser } from '@/lib/community';
import { batch } from '@/lib/demands';

export async function POST(req) {
  if (!req.headers.get('content-type')?.startsWith('application/json')) return fail('请求格式错误');
  const body = await readBody(req);
  const data = readCommunity();
  const user = currentUser(data);
  if (!user) return fail('请先登录后再导入', 401);
  const meta = { author: user.id, role: user.role, createdAt: Date.now() };
  let records;
  if (body?.batch === true) {
    records = batch.filter(job => !data.jobs.some(item => item._id === job._id))
      .map(job => ({ ...job, ...meta }));
  } else {
    const job = {};
    for (const field of ['title', 'company', 'city', 'salary', 'jd', 'keywords']) {
      const value = body?.[field] ?? '';
      if (typeof value !== 'string' || value.length > (field === 'jd' ? 8000 : 200)) return fail('请检查字段长度');
      job[field] = value.trim();
    }
    if (!job.title || !job.company || !job.jd) return fail('请填写岗位名称、企业名称和岗位描述');
    const { keywords, ...fields } = job;
    const skills = [...new Set(keywords.split(/[,，、;；\n]+/).map(name => name.trim()).filter(Boolean))];
    records = [{ ...fields, ...meta, _id: randomUUID(), skills: skills.map(name => ({ name, weight: 1 })) }];
  }
  data.jobs.unshift(...records);
  saveCommunity(data);
  return Response.json({ ok: true, count: records.length, id: records[0]?._id });
}
