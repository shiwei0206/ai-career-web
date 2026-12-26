import test from 'node:test';
import assert from 'node:assert/strict';
import { rankJobs } from '../lib/matching.mjs';
import { buildResumeHtml } from '../lib/resume-html.mjs';

const skills = (...names) => names.map(name => ({ name, weight: 1 }));
const job = {
  _id: 'front', title: '前端开发工程师', city: '杭州', salary: '10–16K',
  skills: skills('JavaScript', 'React', 'CSS')
};
const target = { title: job.title, city: '杭州', salary: '10–15K' };
const react = skills('React');

// 与课程设计报告表 2 对应，空技能列表与零命中参与计算的权重不同。
const cases = [
  ['A 基准', [target], react, 87],
  ['B 技能齐全', [target], job.skills, 100],
  ['C 异地', [{ ...target, city: '北京' }], react, 77],
  ['D 异地且薪资不符', [{ ...target, city: '北京', salary: '20–25K' }], react, 67],
  ['E 未填写技能', [target], [], 100],
  ['F 技能零命中', [target], skills('Python'), 80],
  ['G 不同职位名称', [{ ...target, title: '网页工程师' }], react, 27],
  ['H 无意向', [], job.skills, null],
  ['I 多意向择优', [{ ...target, title: '数据分析师' }, target], react, 87],
  ['J 薪资面议', [{ ...target, salary: '面议' }], react, 85]
];

for (const [label, targets, studentSkills, expected] of cases) {
  test(label, () => {
    const [result] = rankJobs([job], targets, studentSkills);
    assert.equal(result.score, expected);
    if (targets.length > 1) assert.equal(result.target, target.title);
  });
}

test('同分保留首个意向，技能忽略大小写，返回缺口与分项', () => {
  const first = { ...target, title: '高级前端开发工程师', city: '杭州市' };
  const [result] = rankJobs([job], [first, target], skills(' react '));
  assert.equal(result.target, first.title);
  assert.deepEqual(result.parts.map(part => part.value), [100, 100, 100, 33]);
  assert.deepEqual(result.gapSkills, skills('JavaScript', 'CSS'));
});

test('简历导出保留中文并转义用户输入', () => {
  const html = buildResumeHtml({ name: '张同学' }, {
    summary: '<示例>', experience: [{ title: '课设', points: ['A & B'] }]
  });
  assert.match(html, /张同学/);
  assert.match(html, /&lt;示例&gt;/);
  assert.match(html, /A &amp; B/);
});
