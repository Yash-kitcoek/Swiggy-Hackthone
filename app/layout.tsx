import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Campus Table - Group Meal Ordering',
  description: 'Concept prototype for Swiggy Food for Thought 2.0',
  robots: 'noindex, nofollow',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        {children}
        <footer className="fixed bottom-0 left-0 right-0 bg-gray-900 text-gray-400 text-xs text-center py-2">
          Concept prototype for Food for Thought 2.0 • Simulated data where labeled
        </footer>
      </body>
    </html>
  );
}
