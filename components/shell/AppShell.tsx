'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Users, Store, LayoutDashboard, FlaskConical, Sparkles } from 'lucide-react';

const NAV = [
  { href: '/drops', label: 'Drops', icon: Users },
  { href: '/restaurant', label: 'Restaurant', icon: Store },
  { href: '/admin', label: 'Admin', icon: LayoutDashboard },
  { href: '/research', label: 'Research', icon: FlaskConical },
];

export function SquadLogo({ size = 18 }: { size?: number }) {
  return (
    <span className="sq-logo" aria-hidden="true">
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
        <circle cx="8" cy="8" r="3" />
        <circle cx="16" cy="8" r="3" />
        <path d="M3 20c0-3 2.2-5 5-5s5 2 5 5" />
        <path d="M11 20c0-3 2.2-5 5-5s5 2 5 5" />
      </svg>
    </span>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '';
  const isOn = (href: string) => pathname === href || pathname.startsWith(href + '/');

  return (
    <>
      <header className="sq-topbar">
        <div className="sq-topbar-in">
          <Link href="/" className="sq-brand" aria-label="Swiggy Squad home">
            <SquadLogo />
            <span>
              <b>Swiggy Squad</b>
              <small>Order together on campus</small>
            </span>
          </Link>
          <nav className="sq-nav" aria-label="Main">
            {NAV.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} className={isOn(href) ? 'on' : ''} aria-current={isOn(href) ? 'page' : undefined}>
                <Icon size={16} strokeWidth={2.4} />
                {label}
              </Link>
            ))}
          </nav>
          <Link href="/drops" className="sq-btn primary sq-topbar-cta" style={{ height: 38, padding: '0 14px' }}>
            <Sparkles size={15} /> Join a drop
          </Link>
        </div>
      </header>

      <nav className="sq-mobile-nav" aria-label="Main">
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className={isOn(href) ? 'on' : ''}>
            <Icon size={18} strokeWidth={2.4} />
            {label}
          </Link>
        ))}
      </nav>

      <div className="sq-app">{children}</div>

      <footer className="sq-foot">
        Swiggy Squad · concept prototype for Swiggy Food for Thought 2.0 · demo data, no real orders or payments
      </footer>
    </>
  );
}
