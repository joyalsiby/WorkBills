import React, { useState, useRef, useEffect } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../../lib/utils';

interface DatePickerProps {
  value: string; // YYYY-MM-DD
  onChange: (date: string) => void;
  className?: string;
}

export const DatePicker: React.FC<DatePickerProps> = ({ value, onChange, className }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(() => {
    const d = new Date(value);
    return isNaN(d.getTime()) ? new Date() : d;
  });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setIsOpen(false);
    };
    if (isOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = new Date(year, month, 1).getDay();

  const days: (number | null)[] = [];
  for (let i = 0; i < firstDayOfMonth; i++) days.push(null);
  for (let i = 1; i <= daysInMonth; i++) days.push(i);

  const handlePrev = (e: React.MouseEvent) => { e.stopPropagation(); setCurrentMonth(new Date(year, month - 1, 1)); };
  const handleNext = (e: React.MouseEvent) => { e.stopPropagation(); setCurrentMonth(new Date(year, month + 1, 1)); };

  const selectDate = (day: number) => {
    const d = new Date(year, month, day);
    onChange(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
    setIsOpen(false);
  };

  const displayDate = () => {
    const d = new Date(value);
    if (isNaN(d.getTime())) return 'Select date';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const monthName = currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const selObj = new Date(value);
  const isSelected = (day: number) =>
    !isNaN(selObj.getTime()) && selObj.getDate() === day && selObj.getMonth() === month && selObj.getFullYear() === year;

  return (
    <div className={cn('relative w-full', className)} ref={containerRef}>
      {/* Trigger */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          'flex w-full h-9 items-center justify-between rounded-control border bg-surfaceHigh px-3 text-sm text-textMain transition-colors duration-120',
          isOpen
            ? 'border-white/50 bg-overlay'
            : 'border-borderStrong hover:bg-overlay hover:border-white/30'
        )}
      >
        <span className={value ? 'text-textMain' : 'text-textFaint'}>{displayDate()}</span>
        <CalendarIcon className={cn('h-4 w-4 transition-colors', isOpen ? 'text-textMain' : 'text-textMuted')} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            // High contrast: bg-overlay (#282828) which is clearly above surface (#111)
            className="absolute left-0 mt-1.5 p-4 w-[280px] rounded-card border border-borderStrong bg-overlay shadow-pop z-[100]"
          >
            {/* Month nav */}
            <div className="flex justify-between items-center mb-3">
              <span className="text-sm font-semibold text-textMain">{monthName}</span>
              <div className="flex gap-1">
                <button onClick={handlePrev} className="p-1.5 rounded-control hover:bg-overlayHigh text-textMuted hover:text-textMain transition-colors">
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button onClick={handleNext} className="p-1.5 rounded-control hover:bg-overlayHigh text-textMuted hover:text-textMain transition-colors">
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Day headers */}
            <div className="grid grid-cols-7 mb-1.5">
              {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (
                <div key={d} className="text-center text-[9px] font-bold text-textFaint uppercase tracking-wider pb-2">{d}</div>
              ))}
            </div>

            {/* Day grid */}
            <div className="grid grid-cols-7 gap-0.5">
              {days.map((d, i) => (
                <div key={i} className="aspect-square flex items-center justify-center">
                  {d ? (
                    <button
                      onClick={() => selectDate(d)}
                      className={cn(
                        'w-8 h-8 rounded-lg flex items-center justify-center text-xs font-medium transition-colors duration-120',
                        isSelected(d)
                          ? 'bg-textMain text-black font-bold'
                          : 'text-textMain hover:bg-overlayHigh'
                      )}
                    >
                      {d}
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
