import type { Metadata } from 'next';
import './globals.css';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';

export const metadata: Metadata = {
  title: 'eDispatch — Aviation Fuel Operations',
  description: 'Hệ thống điều phối tra nạp nhiên liệu hàng không',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <div style={{ display: 'flex', minHeight: '100vh' }}>
          <Sidebar />
          <div style={{ flex: 1, marginLeft: 260 }}>
            <Header />
            <main style={{ padding: '1.5rem' }}>{children}</main>
          </div>
        </div>
      </body>
    </html>
  );
}
