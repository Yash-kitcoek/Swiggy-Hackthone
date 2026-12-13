import type { Metadata, Viewport } from 'next';
import { Sora, Manrope } from 'next/font/google';
import './globals.css';
import './squad.css';

const sora = Sora({ subsets: ['latin'], weight: ['600', '700', '800'], variable: '--font-h', display: 'swap' });
const manrope = Manrope({ subsets: ['latin'], weight: ['500', '600', '700', '800'], variable: '--font-b', display: 'swap' });

export const metadata: Metadata = {
  title: 'Swiggy Squad - Order together on campus',
  description: 'Group food drops for campus students: join a drop, split the delivery fee, collect with a pickup code. Concept prototype for Swiggy Food for Thought 2.0.',
  robots: 'noindex, nofollow',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#2563eb',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sora.variable} ${manrope.variable}`}>
      <body>
        <div className="sq-blobs" aria-hidden="true"><i className="b1" /><i className="b2" /><i className="b3" /></div>
        <div className="sq-content">{children}</div>
      </body>
    </html>
  );
}
