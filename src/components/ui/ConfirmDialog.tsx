import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, X } from 'lucide-react';
import { Button } from './Button';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: string;
  onConfirm: () => void;
  onCancel: () => void;
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  description,
  onConfirm,
  onCancel,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  destructive = false
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-black/50 backdrop-blur-sm"
          onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            transition={{ duration: 0.18 }}
            className="bg-surface border border-borderStrong rounded-card shadow-pop w-full max-w-sm flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
              <div className="flex items-center gap-2 text-textMain">
                {destructive && <AlertCircle className="w-4 h-4 text-amber-500" />}
                <h3 className="text-sm font-semibold">{title}</h3>
              </div>
              <button
                onClick={onCancel}
                className="p-1.5 rounded-control text-textMuted hover:text-textMain hover:bg-overlay transition-colors"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="px-5 py-5 text-sm text-textMuted leading-relaxed">
              {description}
            </div>
            
            <div className="flex items-center justify-end gap-2 px-5 py-4 bg-surfaceHigh/50 border-t border-border shrink-0">
              <Button onClick={onCancel} variant="ghost" size="sm">{cancelText}</Button>
              <Button 
                onClick={onConfirm} 
                variant={destructive ? "danger" : "primary"} 
                size="sm"
              >
                {confirmText}
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
