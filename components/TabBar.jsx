'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { House, ScanSearch, FileText, UserRound } from 'lucide-react';

const TABS = [
  { path: '/', label: '首页', icon: House, pages: ['/skill'] },
  { path: '/match', label: '匹配', icon: ScanSearch, pages: ['/match/import'] },
  { path: '/resume', label: '简历', icon: FileText, pages: ['/interview'] },
  { path: '/profile', label: '我的', icon: UserRound, pages: ['/account'] }
];

export default function TabBar() {
  const pathname = usePathname();

  return (
    <nav aria-label="主导航" className="tabbar">
      {TABS.map((t) => {
        const active = pathname === t.path || t.pages?.includes(pathname);
        const Icon = t.icon;
        return (
          <Link aria-current={active ? (pathname === t.path ? "page" : "location") : undefined} key={t.path} href={t.path} className={`tabbar-item${active ? ' active' : ''}`}>
            <Icon aria-hidden="true" size={23} strokeWidth={active ? 2.6 : 2} />
            <span className="tabbar-label">{t.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
