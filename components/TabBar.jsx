'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const TABS = [
  { path: '/', label: '首页', icon: '🏠' },
  { path: '/job', label: '岗位', icon: '💼' },
  { path: '/resume', label: '简历', icon: '📄' },
  { path: '/profile', label: '我的', icon: '👤' }
];

export default function TabBar() {
  const pathname = usePathname();

  return (
    <nav className="tabbar">
      {TABS.map((t) => {
        const active = pathname === t.path;
        return (
          <Link key={t.path} href={t.path} className={`tabbar-item${active ? ' active' : ''}`}>
            <span className="tabbar-icon">{t.icon}</span>
            <span className="tabbar-label">{t.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
