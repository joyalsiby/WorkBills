import React, { ButtonHTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', icon, children, ...props }, ref) => {
    const variants = {
      // White button — unmissable CTA
      primary: 'bg-textMain text-black font-semibold hover:bg-primaryHover border border-transparent',
      // Visible elevated panel button
      secondary: 'bg-surfaceHigh text-textMain font-medium border border-borderStrong hover:bg-overlay hover:border-borderStrong hover:text-textMain',
      // Subtle text button — clear hover
      ghost: 'bg-transparent text-textMuted font-medium border border-transparent hover:bg-overlay hover:text-textMain',
      // Red tinted
      danger: 'bg-transparent text-danger font-medium border border-danger/25 hover:bg-danger/15 hover:border-danger/50',
    };

    const sizes = {
      sm: 'h-8  px-3   text-xs  gap-1.5 rounded-control',
      md: 'h-9  px-4   text-sm  gap-2   rounded-control',
      lg: 'h-10 px-5   text-sm  gap-2   rounded-control',
    };

    return (
      <button
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center transition-colors duration-120',
          'disabled:opacity-40 disabled:pointer-events-none shrink-0 cursor-pointer select-none',
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      >
        {icon && <span className="flex-shrink-0 flex items-center">{icon}</span>}
        {children}
      </button>
    );
  }
);
Button.displayName = 'Button';
