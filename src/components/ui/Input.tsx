import React, { InputHTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  prefixNode?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, helperText, prefixNode, ...props }, ref) => {
    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && (
          <label className="text-[10px] font-semibold text-textMuted uppercase tracking-wider">
            {label}
          </label>
        )}
        <div className="relative flex items-center w-full">
          {prefixNode && (
            <div className="absolute left-3 flex items-center justify-center text-textMuted pointer-events-none text-sm z-10">
              {prefixNode}
            </div>
          )}
          <input
            ref={ref}
            className={cn(
              // Base — clearly elevated above the surrounding surface
              'flex w-full h-9 rounded-control bg-surfaceHigh border border-borderStrong px-3 text-sm text-textMain',
              'placeholder:text-textFaint',
              // Focus — bright border ring, slightly lighter bg
              'focus:outline-none focus:border-white/50 focus:bg-overlay',
              // Disabled
              'disabled:cursor-not-allowed disabled:opacity-40',
              'transition-colors duration-120',
              prefixNode && 'pl-8',
              className
            )}
            {...props}
          />
        </div>
        {helperText && <span className="text-xs text-textMuted">{helperText}</span>}
      </div>
    );
  }
);
Input.displayName = 'Input';
