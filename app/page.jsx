'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getUser } from '@/lib/store';

const GRID = [
  { url: '/job', icon: '📋', label: '岗位录入', desc: '录入企业需求 / AI 分析技能' },
  { url: '/skill', icon: '🎯', label: '技能自评', desc: '盘点你已掌握的能力' },
  { url: '/resume', icon: '📄', label: 'AI 简历', desc: '一键生成 / 可视化编辑' },
  { url: '/interview', icon: '🎤', label: '模拟面试', desc: 'AI 面试官 / 文字问答' },
  { url: '/match', icon: '🤝', label: '人岗匹配', desc: '匹配度 / 差距分析' },
  { url: '/profile', icon: '👤', label: '个人中心', desc: '完善资料 / 我的记录' }
];

export default function IndexPage() {
  const [hasProfile, setHasProfile] = useState(false);

  useEffect(() => {
    const u = getUser();
    setHasProfile(!!(u && u.name));
  }, []);

  return (
    <div className="page">
      <div className="card hero-card" style={{ background: 'linear-gradient(135deg,#2f6bff,#6f9bff)', color: '#fff', border: 'none' }}>
        <div style={{ fontSize: 26, fontWeight: 800 }}>AI 职引</div>
        <div style={{ opacity: 0.92, fontSize: 13, marginTop: 4 }}>连接学习与就业，让每一步都有方向</div>
      </div>

      <div className="grid">
        {GRID.map((g) => (
          <Link key={g.url} href={g.url} className="grid-item">
            <div className="grid-icon">{g.icon}</div>
            <div className="grid-label">{g.label}</div>
            <div className="grid-desc">{g.desc}</div>
          </Link>
        ))}
      </div>

      {!hasProfile && (
        <div className="card">
          <div className="subtitle">首次使用请先完善个人资料，AI 功能需要你的技能信息。</div>
          <Link href="/profile" className="btn btn-primary btn-block" style={{ textDecoration: 'none' }}>
            去完善资料
          </Link>
        </div>
      )}
    </div>
  );
}
