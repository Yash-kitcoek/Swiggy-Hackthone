import { HTMLAttributes, forwardRef } from 'react';
import clsx from 'clsx';
import { DataSourceBadge } from '@/lib/types';

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warning' | 'error' | 'info' | DataSourceBadge;
  size?: 'sm' | 'md';
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  ({ variant = 'default', size = 'md', className, children, ...props }, ref) => {
    return (
      <span
        ref={ref}
        className={clsx(
          'inline-flex items-center font-medium rounded',
          {
            // Sizes
            'px-2 py-0.5 text-xs': size === 'sm',
            'px-2.5 py-1 text-xs': size === 'md',
            
            // Data source variants
            'bg-green-100 text-green-800': variant === 'LIVE MCP',
            'bg-blue-100 text-blue-800': variant === 'SEEDED',
            'bg-purple-100 text-purple-800': variant === 'SIMULATED',
            
            // Standard variants (non-conflicting)
            'bg-gray-100 text-gray-800': variant === 'default',
            'bg-yellow-100 text-yellow-800': variant === 'warning',
            'bg-red-100 text-red-800': variant === 'error',
          },
          // Handle success and info separately to avoid duplicate key
          variant === 'success' && 'bg-green-100 text-green-800',
          variant === 'info' && 'bg-blue-100 text-blue-800',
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
