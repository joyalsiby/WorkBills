import React, { useState } from 'react';
import { FileText, Search, Trash2, ArrowDown, ArrowUp } from 'lucide-react';
import { useAppContext } from '../store/AppContext';
import { Button } from './ui/Button';
import { motion, AnimatePresence } from 'framer-motion';

export const HistoryView: React.FC = () => {
  const { history, setCurrentBill, setActiveView, deleteBill, settings } = useAppContext();
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');

  const filtered = history.filter(b => {
    const searchLower = searchQuery.toLowerCase();
    const titleMatch = b.title.toLowerCase().includes(searchLower);
    const tasksMatch = b.tasks.some(t => 
      t.name.toLowerCase().includes(searchLower) || 
      t.description.toLowerCase().includes(searchLower)
    );
    return titleMatch || tasksMatch;
  });
  const sorted = [...filtered].sort((a, b) => {
    const dA = new Date(a.date).getTime(), dB = new Date(b.date).getTime();
    return sortOrder === 'desc' ? dB - dA : dA - dB;
  });

  return (
    <div className="flex flex-col w-full pb-10 gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-textMain flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-textMuted" />
            Billing History
          </h1>
          <p className="text-sm text-textMuted mt-0.5">View and manage all past bills</p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-textFaint pointer-events-none" />
            <input
              type="text"
              placeholder="Search bills..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-9 bg-surfaceHigh border border-borderStrong rounded-control pl-9 pr-3 text-sm text-textMain placeholder:text-textFaint focus:outline-none focus:border-white/40 focus:bg-overlay transition-colors"
            />
          </div>
          <Button
            variant="secondary"
            size="md"
            onClick={() => setSortOrder(p => p === 'desc' ? 'asc' : 'desc')}
            icon={sortOrder === 'desc' ? <ArrowDown className="w-3.5 h-3.5" /> : <ArrowUp className="w-3.5 h-3.5" />}
          >
            {sortOrder === 'desc' ? 'Newest' : 'Oldest'}
          </Button>
        </div>
      </div>

      {/* Empty state */}
      {history.length === 0 && (
        <div className="text-center py-14 px-4 rounded-card border border-dashed border-border">
          <FileText className="w-10 h-10 text-textFaint mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-textMain mb-1">No History Yet</h3>
          <p className="text-xs text-textMuted">Create your first bill to see it here.</p>
        </div>
      )}

      {/* Bill list */}
      <div className="flex flex-col gap-2">
        <AnimatePresence>
          {sorted.map((bill) => {
            const total = bill.tasks.reduce((acc, t) =>
              acc + t.costs.reduce((cAcc, c) => cAcc + c.quantity * c.unitCost, 0), 0);

            return (
              <motion.div
                layout
                key={bill.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 px-4 py-3.5 bg-surfaceHigh border border-border rounded-card hover:bg-overlay hover:border-borderStrong transition-colors group"
              >
                <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                  <h3 className="text-sm font-semibold text-textMain truncate">{bill.title}</h3>
                  <div className="flex items-center gap-2 text-xs text-textMuted">
                    <span>{new Date(bill.date).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</span>
                    <span className="text-textFaint">·</span>
                    <span>{bill.tasks.length} {bill.tasks.length === 1 ? 'task' : 'tasks'}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end shrink-0">
                  <div className="flex flex-col items-start sm:items-end">
                    <span className="text-[10px] text-textFaint font-bold uppercase tracking-widest">Total</span>
                    <span className="text-sm font-bold text-textMain">{settings.currencySymbol}{total.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => { setCurrentBill(bill); setActiveView('editor'); }}
                    >
                      Open
                    </Button>
                    <button
                      onClick={() => deleteBill(bill.id)}
                      className="flex items-center justify-center w-8 h-8 rounded-control text-textFaint hover:text-danger hover:bg-danger/15 transition-colors shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
};
