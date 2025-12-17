import './globals.css';
import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = {
  title: 'SoarCaster - NSW Paragliding Conditions',
  description: 'Real-time flight conditions for NSW coastal paragliding sites. Find the best flying conditions now.',
  keywords: ['paragliding', 'NSW', 'Australia', 'wind conditions', 'flying', 'soaring'],
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#0c0c0c',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-[#0c0c0c] text-zinc-100 antialiased">
        {children}
      </body>
    </html>
  );
}
