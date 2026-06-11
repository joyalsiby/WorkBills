import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Search, FileText, CheckSquare } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppContext } from '../store/AppContext';

interface SearchResult {
  type: 'bill' | 'task';
  billId: string;
  billTitle: string;
  taskId?: string;
  taskName?: string;
  date: string;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ open, onClose }) => {
  const { history, setCurrentBill, setActiveView } = useAppContext();
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Reset when opened
  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIdx(0);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  const results: SearchResult[] = query.trim()
    ? history.flatMap(bill => {
        const q = query.toLowerCase();
        const billMatches = bill.title.toLowerCase().includes(q);
        const taskResults: SearchResult[] = bill.tasks
          .filter(t => t.name.toLowerCase().includes(q) || (t.description ?? '').toLowerCase().includes(q))
          .map(t => ({ type: 'task', billId: bill.id, billTitle: bill.title, taskId: t.id, taskName: t.name, date: bill.date }));

        const billResult: SearchResult[] = billMatches
          ? [{ type: 'bill', billId: bill.id, billTitle: bill.title, date: bill.date }]
          : [];

        return [...billResult, ...taskResults];
      })
    : history.slice(0, 8).map(b => ({ type: 'bill', billId: b.id, billTitle: b.title, date: b.date }));

  const navigate = useCallback((result: SearchResult) => {
    const bill = history.find(b => b.id === result.billId);
    if (!bill) return;
    setCurrentBill(bill);
    setActiveView('editor');
    onClose();
  }, [history, setCurrentBill, setActiveView, onClose]);

  // Scroll selected item into view
  useEffect(() => {
    if (!listRef.current) return;
    const item = listRef.current.querySelector(`[data-idx="${selectedIdx}"]`) as HTMLElement;
    item?.scrollIntoView({ block: 'nearest' });
  }, [selectedIdx]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSelectedIdx(i => Math.min(i + 1, results.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSelectedIdx(i => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter') { if (results[selectedIdx]) navigate(results[selectedIdx]); }
    else if (e.key === 'Escape') { onClose(); }
  };

  const fmt = (date: string) =>
    new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(date));

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.12 }}
          className="fixed inset-0 z-[200] flex items-start justify-center pt-[12vh] px-4 bg-black/50 backdrop-blur-sm"
          onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -12 }}
            transition={{ duration: 0.15 }}
            className="w-full max-w-lg bg-surfaceHigh border border-borderStrong rounded-card shadow-pop overflow-hidden"
            onMouseDown={e => e.stopPropagation()}
          >
            {/* Search input bar */}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
              <Search className="w-4 h-4 text-textFaint shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={e => { setQuery(e.target.value); setSelectedIdx(0); }}
                onKeyDown={handleKeyDown}
                placeholder="Search bills and tasks…"
                className="flex-1 bg-transparent text-sm text-textMain placeholder:text-textFaint outline-none"
              />
              {query && (
                <button onClick={() => setQuery('')} className="text-xs text-textFaint hover:text-textMuted transition-colors">
                  Clear
                </button>
              )}
              <kbd className="text-[10px] text-textFaint border border-border rounded px-1.5 py-0.5 font-mono shrink-0">ESC</kbd>
            </div>

            {/* Results */}
            <div ref={listRef} className="max-h-[360px] overflow-y-auto custom-scrollbar py-1">
              {results.length === 0 ? (
                <div className="py-10 text-center text-sm text-textFaint">No results for "{query}"</div>
              ) : (
                results.map((r, idx) => (
                  <button
                    key={`${r.billId}-${r.taskId ?? 'bill'}`}
                    data-idx={idx}
                    onClick={() => navigate(r)}
                    onMouseEnter={() => setSelectedIdx(idx)}
                    className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors ${
                      idx === selectedIdx ? 'bg-overlay' : 'hover:bg-overlay'
                    }`}
                  >
                    <span className="shrink-0 text-textFaint">
                      {r.type === 'bill'
                        ? <FileText className="w-3.5 h-3.5" />
                        : <CheckSquare className="w-3.5 h-3.5" />
                      }
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-textMain truncate">
                        {r.type === 'task' ? r.taskName : r.billTitle}
                      </div>
                      {r.type === 'task' && (
                        <div className="text-xs text-textFaint truncate">{r.billTitle}</div>
                      )}
                    </div>
                    <span className="text-xs text-textFaint shrink-0">{fmt(r.date)}</span>
                  </button>
                ))
              )}
            </div>

            {/* Footer hint */}
            <div className="flex items-center gap-4 px-4 py-2 border-t border-border">
              <span className="text-[10px] text-textFaint flex items-center gap-1">
                <kbd className="border border-border rounded px-1 py-0.5 font-mono">↑↓</kbd> navigate
              </span>
              <span className="text-[10px] text-textFaint flex items-center gap-1">
                <kbd className="border border-border rounded px-1 py-0.5 font-mono">↵</kbd> open
              </span>
              <span className="text-[10px] text-textFaint ml-auto">Ctrl+K to toggle</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
