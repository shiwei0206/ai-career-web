'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Compass, UserRound, ChartNoAxesColumn, ScanSearch, FileText, Mic, ChevronRight, ArrowRight, Check } from 'lucide-react';
import { getUser, listTargets } from '@/lib/store';

function Landscape() {
  return (
    <svg className="landscape" viewBox="0 0 420 210" aria-hidden="true">
      <circle cx="295" cy="84" r="50" fill="#ffe4c2" />
      <path fill="#b0a6d8" d="M0 196 105 147 134 153 214 93 257 125 354 69 420 104V210H0Z"/>
      <path fill="#8478b7" d="M0 210 145 172 221 131 254 143 344 90 420 129V210Z"/>
      <path fill="#5c538e" d="M0 210Q135 175 201 181T420 119V210Z"/>
      <path fill="#3c365f" d="M154 210Q280 198 330 168T420 158V210Z"/>
      <path d="M234 210Q320 184 268 176T316 145Q362 135 344 91" stroke="white" strokeWidth="2" strokeDasharray="4 5" fill="none"/>
      <path d="M344 91V50" stroke="#403659" strokeWidth="3"/>
      <path d="M345 50l31 9-31 10Z" fill="#de6749"/>
      <path d="M206 54q6-2 10 4 3-7 9-7m-43 21q5-2 8 3 3-6 8-6" fill="none" stroke="#605784" strokeWidth="2"/>
    </svg>
  );
}

export default function IndexPage() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    setCount(getUser()?.name ? (listTargets().length ? 2 : 1) : 0);
  }, []);

  const tools = [
    ['/skill', ChartNoAxesColumn, '技能自评', '记录技能等级和项目经验'],
    ['/match', ScanSearch, '人岗匹配', '按求职意向查找企业岗位'],
    ['/resume', FileText, '我的简历', '根据个人经历生成并编辑简历'],
    ['/interview', Mic, '模拟面试', '练习面试问答，查看反馈报告']
  ];

  return (
    <div className="page home">
      <header className="row-between">
        <h1><Compass size={28} aria-hidden="true"/>职引</h1>
        <Link href="/profile" aria-label="个人中心"><UserRound size={21}/></Link>
      </header>
      <section className="journey">
        <Landscape />
        <div className="progress">求职档案 <span>{count} / 2</span></div>
        <h2>{['完善个人资料', '录入求职意向', '档案已就绪'][count]}</h2>
        <div className="segments">{[1, 2].map(step => <i key={step} className={count >= step ? 'filled' : ''}/>)}</div>
        <Link href={count === 2 ? '/resume' : '/profile'}>{['开始填写', '继续填写', '查看简历'][count]}<ArrowRight size={17}/></Link>
      </section>
      <Link href="/profile" className="setup">
        {['个人资料', '求职意向'].map((label, index) => (
          <span key={label} className={count >= index ? 'current' : ''}>
            <b>{count > index ? <Check size={15} aria-label="已完成"/> : index + 1}</b>{label}
          </span>
        ))}
        <ChevronRight size={18}/>
      </Link>
      <h2 className="tools-title">求职工具</h2>
      <div className="tools">
        {tools.map(([url, Icon, title, description]) => (
          <Link key={url} href={url}>
            <Icon size={23} aria-hidden="true"/>
            <div><strong>{title}</strong><p>{description}</p></div>
            <ChevronRight size={18} aria-hidden="true"/>
          </Link>
        ))}
      </div>
    </div>
  );
}
