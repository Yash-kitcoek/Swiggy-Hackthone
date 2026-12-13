'use client';

import { useRef } from 'react';
import { useTilt } from '@/lib/hooks/motion';

/** Wraps server-rendered content so its [data-tilt] children get the 3D pointer tilt. */
export function TiltGroup({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useTilt(ref, 6);
  return <div ref={ref} className={className}>{children}</div>;
}
