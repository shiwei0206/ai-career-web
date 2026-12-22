import './globals.css';
import TabBar from '@/components/TabBar';

export const metadata = {
  title: 'AI 职引',
  description: '连接学习与就业，让每一步都有方向'
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
  themeColor: '#2f6bff'
};

export default function RootLayout({ children }) {
  return (
    <html lang="zh-CN">
      <body>
        <main className="app-shell">{children}</main>
        <TabBar />
      </body>
    </html>
  );
}
