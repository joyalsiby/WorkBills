import React from 'react';
import { cn } from '../../lib/utils';
import { motion } from 'framer-motion';

export interface SwitchProps {
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  className?: string;
}

export const Switch: React.FC<SwitchProps> = ({ checked, onCheckedChange, className }) => {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onCheckedChange?.(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent',
        'transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30',
        'disabled:cursor-not-allowed disabled:opacity-40',
        checked ? 'bg-textMain' : 'bg-borderStrong hover:bg-overlay',
        className
      )}
    >
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 700, damping: 38, mass: 0.6 }}
        className={cn(
          'pointer-events-none block h-5 w-5 rounded-full shadow-md ring-0',
          checked ? 'bg-black' : 'bg-textMuted'
        )}
        animate={{ x: checked ? 20 : 1 }}
      />
    </button>
  );
};
