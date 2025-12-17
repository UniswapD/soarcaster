import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'SoarCaster - NSW Paragliding Conditions',
  description: 'Real-time flight conditions for NSW coastal paragliding sites',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-zinc-950 text-zinc-100">
        {children}
        <footer className="fixed bottom-0 left-0 right-0 p-2 text-center text-xs text-zinc-500 bg-zinc-950/80 backdrop-blur">
          ⚠️ Pilot Disclaimer: Always verify conditions on-site. This tool is for planning only.
        </footer>
      </body>
    </html>
  );
}
