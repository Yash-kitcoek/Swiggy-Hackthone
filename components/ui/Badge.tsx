import { HTMLAttributes, forwardRef } from 'react';
import clsx from 'clsx';
import { DataSource } from '@/lib/types';

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warning' | 'error' | 'info' | DataSource;
  size?: 'sm' | 'md';
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  ({ variant = 'default', size = 'md', className, children, ...props }, ref) => {
    return (
      <span
        ref={ref}
        className={clsx(
          'inline-flex items-center gap-1 font-bold rounded-full border',
          {
            // Sizes
            'px-2 py-0.5 text-[11px]': size === 'sm',
            'px-2.5 py-1 text-xs': size === 'md',
            
            // Data source variants
            'bg-emerald-50 text-emerald-700 border-emerald-200': variant === 'LIVE_MCP',
            'bg-blue-50 text-blue-700 border-blue-200': variant === 'SEEDED',
            'bg-violet-50 text-violet-700 border-violet-200': variant === 'SIMULATED',
            
            // Standard variants (non-conflicting)
            'bg-slate-100 text-slate-700 border-slate-200': variant === 'default',
            'bg-amber-50 text-amber-700 border-amber-200': variant === 'warning',
            'bg-rose-50 text-rose-700 border-rose-200': variant === 'error',
          },
          // Handle success and info separately to avoid duplicate key
          variant === 'success' && 'bg-emerald-50 text-emerald-700 border-emerald-200',
          variant === 'info' && 'bg-cyan-50 text-cyan-700 border-cyan-200',
          className
        )}
        {...props}
      >
        {children}
      </span>
    );
  }
);

Badge.displayName = 'Badge';
