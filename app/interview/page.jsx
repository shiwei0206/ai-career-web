'use client';

import { Mic } from 'lucide-react';

import { useState } from 'react';
import { api, showToast } from '@/lib/api';
import { getResume, addInterview } from '@/lib/store';

const MAX_ROUNDS = 6;

export default function InterviewPage() {
  const [stage, setStage] = useState('idle'); // idle / interviewing / report
  const [history, setHistory] = useState([]);
  const [currentQ, setCurrentQ] = useState('');
  const [round, setRound] = useState(1);
  const [answer, setAnswer] = useState('');
  const [report, setReport] = useState(null);
  const [busy, setBusy] = useState(false);

  async function start() {
    setBusy(true);
    setStage('interviewing');
    setHistory([]);
    setRound(1);
    setReport(null);
    setAnswer('');
    try {
      const resume = getResume() || {};
      await next(resume, [], 1);
    } finally {
      setBusy(false);
    }
  }

  async function next(resume, history, round) {
    try {
      const res = await api('interview-question', { resume, history, round });
      setCurrentQ(res.question);
      setRound(round);
      if (res.done) setRound(round);
    } catch (e) {
      showToast(e.message);
    }
  }

  async function submit() {
    const a = answer.trim();
    if (!a) {
      showToast('请先回答');
      return;
    }
    const newHistory = [...history, { question: currentQ, answer: a }];
    setHistory(newHistory);
    setAnswer('');
    setBusy(true);

    if (newHistory.length >= MAX_ROUNDS) {
      await finish(newHistory);
      return;
    }
    const resume = getResume() || {};
    await next(resume, newHistory, newHistory.length + 1);
    setBusy(false);
  }

  async function finish(history) {
    try {
      const resume = getResume() || {};
      const res = await api('interview-report', { resume, history });
      setReport(res.report);
      setStage('report');
      addInterview({ resume, history, report: res.report });
    } catch (e) {
      showToast(e.message);
    } finally {
      setBusy(false);
    }
  }

  function restart() {
    setStage('idle');
    setHistory([]);
    setCurrentQ('');
    setReport(null);
    setAnswer('');
  }

  if (stage === 'idle') {
    return (
      <div className="page">
        <div className="page-title">模拟面试</div>
        <div className="card" style={{ textAlign: 'center', padding: '32px 16px' }}>
          <Mic size={38} color="var(--primary)" aria-hidden="true" />
          <div className="subtitle" style={{ marginTop: 12 }}>
            AI 面试官将基于你的简历动态提问，共 {MAX_ROUNDS} 轮（一面专业深度 + 二面综合素质），结束后生成短板诊断报告
          </div>
          <button className="btn btn-primary btn-block" onClick={start}>
            开始面试
          </button>
        </div>
      </div>
    );
  }

  if (stage === 'interviewing') {
    const stageName = round <= 3 ? '一面 · 专业深度' : '二面 · 综合素质';
    return (
      <div className="page">
        <div className="row-between">
          <div className="page-title" style={{ margin: 0 }}>模拟面试</div>
          <span className="muted">
            第 {round} / {MAX_ROUNDS} 轮 · {stageName}
          </span>
        </div>

        <div className="card">
          <div className="field-label">面试官提问</div>
          <div style={{ fontSize: 16, fontWeight: 600, lineHeight: 1.7 }}>{currentQ || '正在生成问题...'}</div>
        </div>

        <div className="card">
          <div className="field-label">你的回答</div>
          <textarea
            className="textarea"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="输入你的回答..."
            disabled={busy}
          />
          <button className="btn btn-primary btn-block" onClick={submit} disabled={busy || !currentQ}>
            {busy ? '处理中...' : round >= MAX_ROUNDS ? '提交并生成报告' : '提交回答'}
          </button>
        </div>

        {history.length > 0 && (
          <div className="card">
            <div className="subtitle">历史问答（{history.length}）</div>
            {history.map((h, i) => (
              <div key={i} style={{ marginBottom: 12 }}>
                <div style={{ fontWeight: 600 }}>Q{i + 1}：{h.question}</div>
                <div className="muted" style={{ fontSize: 13 }}>答：{h.answer}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // report 阶段
  const r = report || {};
  return (
    <div className="page">
      <div className="page-title">面试报告</div>

      <div className="card" style={{ textAlign: 'center', padding: '24px 16px' }}>
        <div style={{ fontSize: 40, fontWeight: 800, color: 'var(--primary)' }}>{r.score ?? '--'}</div>
        <div className="muted">综合得分</div>
        <p style={{ marginTop: 12, textAlign: 'left' }}>{r.summary || ''}</p>
      </div>

      {r.weakPoints && r.weakPoints.length > 0 && (
        <div className="card">
          <div className="resume-sec-t">短板诊断</div>
          {r.weakPoints.map((w, i) => (
            <div key={i} style={{ marginBottom: 12 }}>
              <div style={{ fontWeight: 700 }}>
                {w['维度'] || w.dimension || '维度'}：<span className="muted">{w['问题'] || w.problem || ''}</span>
              </div>
              <div className="muted" style={{ fontSize: 13 }}>建议：{w['建议'] || w.advice || ''}</div>
            </div>
          ))}
        </div>
      )}

      {r.suggestions && r.suggestions.length > 0 && (
        <div className="card">
          <div className="resume-sec-t">提升建议</div>
          <ul style={{ paddingLeft: 20 }}>
            {r.suggestions.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
      )}

      <button className="btn btn-primary btn-block" onClick={restart}>
        再来一次
      </button>
    </div>
  );
}
