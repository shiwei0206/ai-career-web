// 加权匹配：学生技能 vs 岗位技能（按名称归一化后匹配，累加岗位侧权重）
function computeScore(studentNames, jobSkills) {
  if (!jobSkills || jobSkills.length === 0) return { score: 0, matched: [], gap: jobSkills || [] };

  let totalWeight = 0;
  let hitWeight = 0;
  const matched = [];
  const gap = [];

  jobSkills.forEach((s) => {
    const w = Number(s.weight) || 1;
    totalWeight += w;
    if (studentNames.has((s.name || '').trim().toLowerCase())) {
      hitWeight += w;
      matched.push(s);
    } else {
      gap.push(s);
    }
  });

  const score = totalWeight === 0 ? 0 : Math.round((hitWeight / totalWeight) * 100);
  return { score, matched, gap };
}

function occupation(title) {
  return String(title).normalize('NFKC').toLowerCase()
    .replace(/初级|高级|中级|资深|实习生?|工程师|开发人员|岗位|[\s·-]/g, '');
}

function similarity(left, right) {
  const wanted = occupation(left);
  const offered = occupation(right);
  if (!wanted || !offered) return 0;
  if (wanted === offered) return 100;
  if (wanted.includes(offered) || offered.includes(wanted)) return 90;
  const pairs = text => new Set(Array.from(text.slice(1), (_, index) => text.slice(index, index + 2)));
  const first = pairs(wanted);
  const second = pairs(offered);
  const overlap = [...first].filter(pair => second.has(pair)).length;
  return Math.round(200 * overlap / (first.size + second.size || 1));
}

function salaryRange(value) {
  const match = String(value || '').normalize('NFKC').trim().match(/^(\d+(?:\.\d+)?)\s*k?\s*[-~–—至]\s*(\d+(?:\.\d+)?)\s*k$/i);
  if (!match || Number(match[1]) > Number(match[2])) return null;
  return [Number(match[1]), Number(match[2])];
}

function compare(target, job, skillScore) {
  const parts = [{ label: '岗位名称', value: similarity(target.title, job.title), weight: 60 }];
  if (target.city && target.city !== '不限' && job.city && job.city !== '不限') {
    const city = text => text.trim().replace(/市$/, '');
    parts.push({ label: '城市', value: city(target.city) === city(job.city) ? 100 : 0, weight: 10 });
  }
  const wanted = salaryRange(target.salary);
  const offered = salaryRange(job.salary);
  if (wanted && offered) {
    const overlap = wanted[0] <= offered[1] && offered[0] <= wanted[1];
    parts.push({ label: '薪资区间重叠', value: overlap ? 100 : 0, weight: 10 });
  }
  if (skillScore !== null) parts.push({ label: '技能覆盖', value: skillScore, weight: 20 });
  const total = parts.reduce((sum, part) => sum + part.weight, 0);
  const score = Math.round(parts.reduce((sum, part) => sum + part.weight * part.value, 0) / total);
  return { score, parts, target: target.title };
}

// 同分时保留最先填写的意向。没有意向时仍可浏览岗位和技能缺口。
export function rankJobs(jobs, targets, studentSkills) {
  const names = new Set(studentSkills.map(skill => skill.name.trim().toLowerCase()));
  return jobs.map(job => {
    const { score, matched, gap } = computeScore(names, job.skills);
    const skillScore = studentSkills.length && job.skills.length ? score : null;
    let best = { score: null };
    for (const target of targets) {
      const current = compare(target, job, skillScore);
      if (best.score === null || current.score > best.score) best = current;
    }
    return {
      ...job, jobId: job._id, ...best,
      matchedSkills: matched, gapSkills: gap
    };
  }).sort((left, right) => right.score - left.score);
}
