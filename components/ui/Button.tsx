import { ButtonHTMLAttributes, forwardRef } from 'react';
import clsx from 'clsx';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'accent' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ 
    variant = 'primary', 
    size = 'md', 
    fullWidth = false,
    loading = false,
    className, 
    children, 
    disabled,
    ...props 
  }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={clsx(
          'inline-flex items-center justify-center gap-2 font-extrabold transition-all duration-200',
          'focus:outline-none focus:ring-2 focus:ring-offset-2',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          'rounded-[13px]',
          {
            // Variants
            'bg-gradient-to-br from-primary-600 to-cyan-500 text-white shadow-[0_8px_22px_rgba(37,99,235,0.32)] hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(6,182,212,0.42)] focus:ring-primary-500 disabled:hover:translate-y-0': 
              variant === 'primary',
            'bg-white/85 border border-slate-200 text-slate-800 hover:border-primary-300 hover:text-primary-600 focus:ring-primary-300': 
              variant === 'secondary',
            'bg-gradient-to-br from-violet-600 to-indigo-500 text-white shadow-[0_8px_22px_rgba(124,58,237,0.3)] hover:-translate-y-0.5 focus:ring-violet-500': 
              variant === 'accent',
            'border-2 border-primary-500 text-primary-600 bg-white/60 hover:bg-primary-50 focus:ring-primary-500': 
              variant === 'outline',
            'text-slate-600 hover:bg-white/70 hover:text-slate-900 focus:ring-slate-300': 
              variant === 'ghost',
            
            // Sizes
            'px-3.5 h-9 text-sm': size === 'sm',
            'px-5 h-11 text-[15px]': size === 'md',
            'px-7 h-[52px] text-base': size === 'lg',
            
            // Full width
            'w-full': fullWidth,
          },
          className
        )}
        {...props}
      >
        {loading && (
          <svg 
            className="animate-spin -ml-1 mr-2 h-4 w-4" 
            xmlns="http://www.w3.org/2000/svg" 
            fill="none" 
            viewBox="0 0 24 24"
          >
            <circle 
              className="opacity-25" 
              cx="12" 
              cy="12" 
              r="10" 
              stroke="currentColor" 
              strokeWidth="4"
            />
            <path 
              className="opacity-75" 
              fill="currentColor" 
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
