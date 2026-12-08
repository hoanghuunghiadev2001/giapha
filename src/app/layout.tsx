import type { Metadata, Viewport } from 'next';
import { Be_Vietnam_Pro, Noto_Serif } from 'next/font/google';
import './globals.css';

const body = Be_Vietnam_Pro({
  variable: '--font-body',
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
});

const display = Noto_Serif({
  variable: '--font-display',
  subsets: ['latin', 'vietnamese'],
  weight: ['600', '700'],
});

export const metadata: Metadata = {
  title: { default: 'Gia phả trực tuyến', template: '%s · Gia phả' },
  description: 'Số hóa gia phả, cây dòng họ, lịch giỗ âm lịch và kết nối con cháu.',
};

export const viewport: Viewport = { themeColor: '#8b1e1e' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <body className={`${body.variable} ${display.variable} font-sans antialiased`}>{children}</body>
    </html>
  );
}
