import React, { useState, useEffect, useCallback } from 'react';
import { useAppContext } from '../store/AppContext';
import { FileText, Plus, Settings, ChevronLeft, ChevronRight, Search, Trash2, ArrowDown, ArrowUp, History, LayoutDashboard } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

export const Sidebar: React.FC = () => {
  const { history, currentBill, activeView, deleteBill, hasUnsavedChanges, requestNavigation } = useAppContext();

  const [width, setWidth] = useState(264);
  const [isResizing, setIsResizing] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 1024);

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth <= 1024;
      if (mobile && !isMobile) setIsCollapsed(true);
      if (!mobile && isMobile) setIsCollapsed(false);
      setIsMobile(mobile);
    };
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, [isMobile]);

  const startResizing = useCallback((e: React.MouseEvent) => { e.preventDefault(); setIsResizing(true); }, []);
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isResizing) return;
    const w = e.clientX;
    if (w < 120) setIsCollapsed(true);
    else if (w < 180) { setIsCollapsed(false); setWidth(180); }
    else if (w > 420) setWidth(420);
    else { setIsCollapsed(false); setWidth(w); }
  }, [isResizing]);
  const handleMouseUp = useCallback(() => setIsResizing(false), []);

  useEffect(() => {
    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing, handleMouseMove, handleMouseUp]);

  const toggleCollapse = () => {
    if (isCollapsed) { setIsCollapsed(false); if (width < 180) setWidth(264); }
    else setIsCollapsed(true);
  };

  const filteredHistory = history.filter(b => {
    const searchLower = searchQuery.toLowerCase();
    const titleMatch = b.title.toLowerCase().includes(searchLower);
    const tasksMatch = b.tasks.some(t => 
      t.name.toLowerCase().includes(searchLower) || 
      t.description.toLowerCase().includes(searchLower)
    );
    return titleMatch || tasksMatch;
  });
  const sorted = [...filteredHistory].sort((a, b) => {
    const dA = new Date(a.date).getTime(), dB = new Date(b.date).getTime();
    return sortOrder === 'desc' ? dB - dA : dA - dB;
  });
  const displayed = sorted.slice(0, 3);

  // Helper: icon-only or full nav button
  const NavButton: React.FC<{
    label: string;
    icon: React.ReactNode;
    active: boolean;
    onClick: () => void;
  }> = ({ label, icon, active, onClick }) => (
    <button
      onClick={onClick}
      title={isCollapsed ? label : ''}
      className={cn(
        'flex items-center gap-2.5 rounded-control text-sm transition-colors duration-120 w-full group',
        isCollapsed ? 'h-9 w-9 justify-center p-0 mx-auto' : 'h-9 px-2.5',
        active
          ? 'bg-overlay text-textMain font-medium'
          : 'text-textMuted hover:bg-surfaceHigh hover:text-textMain'
      )}
    >
      <span className="shrink-0 flex items-center">{icon}</span>
      {!isCollapsed && <span className="truncate text-sm leading-none">{label}</span>}
    </button>
  );

  return (
    <>
      {/* Mobile overlay backdrop */}
      {isMobile && !isCollapsed && (
        <div
          className="fixed inset-0 bg-black/50 z-40 backdrop-blur-sm"
          onClick={() => setIsCollapsed(true)}
        />
      )}

      {/* Layout spacer */}
      <motion.div
        animate={{ width: isMobile ? 52 : (isCollapsed ? 52 : width) }}
        transition={isResizing ? { duration: 0 } : { type: 'spring', stiffness: 500, damping: 45 }}
        className="shrink-0 h-full"
      />

      {/* Sidebar panel */}
      <motion.div
        animate={{ width: isCollapsed ? 52 : (isMobile ? 264 : width) }}
        transition={isResizing ? { duration: 0 } : { type: 'spring', stiffness: 500, damping: 45 }}
        className="fixed top-0 bottom-0 left-0 z-50 flex flex-col overflow-hidden bg-surface border-r border-border"
      >
        {/* Resize handle */}
        {!isMobile && !isCollapsed && (
          <div
            onMouseDown={startResizing}
            className="absolute top-0 right-0 w-[3px] h-full cursor-col-resize z-30 hover:bg-borderStrong transition-colors"
            title="Drag to resize"
          />
        )}

        {/* ── Header ──────────────────────────────────────────── */}
        <div className={cn(
          'flex items-center h-14 shrink-0 border-b border-border px-3',
          isCollapsed ? 'justify-center' : 'justify-between gap-2'
        )}>
          {!isCollapsed && (
            <div className="flex items-center gap-2.5 overflow-hidden">
              <img src="./logo.svg" alt="Logo" className="w-5 h-5 shrink-0" />
              <span className="text-sm font-semibold text-textMain truncate tracking-tight">Work Bills</span>
            </div>
          )}
          {isCollapsed && <img src="./logo.svg" alt="Logo" className="w-5 h-5 shrink-0" />}
          {!isCollapsed && (
            <button
              onClick={() => requestNavigation('new-bill')}
              title="New Bill"
              className="flex items-center justify-center w-7 h-7 rounded-md text-textMuted hover:text-textMain hover:bg-surfaceHigh transition-colors shrink-0"
            >
              <Plus className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* ── Scrollable middle ────────────────────────────────── */}
        <div className="flex-grow overflow-y-auto overflow-x-hidden flex flex-col hide-scrollbar">

          {/* Search + Sort */}
          {!isCollapsed && (
            <div className="px-3 pt-4 pb-3 flex flex-col gap-2.5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-textFaint px-0.5">Recent Bills</p>
              <div className="flex gap-1.5">
                {/* Search */}
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-textFaint pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full h-8 rounded-control bg-surfaceHigh border border-borderStrong pl-8 pr-2.5 text-xs text-textMain placeholder:text-textFaint focus:outline-none focus:border-white/40 focus:bg-overlay transition-colors"
                  />
                </div>
                {/* Sort toggle */}
                <button
                  onClick={() => setSortOrder(p => p === 'desc' ? 'asc' : 'desc')}
                  title={sortOrder === 'desc' ? 'Sort Oldest First' : 'Sort Newest First'}
                  className="flex items-center justify-center w-8 h-8 rounded-control border border-borderStrong bg-surfaceHigh text-textMuted hover:text-textMain hover:bg-overlay hover:border-borderStrong transition-colors shrink-0"
                >
                  {sortOrder === 'desc' ? <ArrowDown className="w-3.5 h-3.5" /> : <ArrowUp className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          )}

          {/* Collapsed: new bill button */}
          {isCollapsed && (
            <div className="flex justify-center pt-4 pb-3">
              <button
                onClick={() => requestNavigation('new-bill')}
                title="New Bill"
                className="flex items-center justify-center w-8 h-8 rounded-md border border-borderStrong text-textMuted hover:text-textMain hover:bg-surfaceHigh transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Bill list */}
          {!isCollapsed && (
            <div className="px-3 flex flex-col gap-px">
              {history.length === 0 && (
                <p className="text-xs text-textFaint italic px-1 py-3">No bills yet.</p>
              )}
              <AnimatePresence>
                {displayed.map(bill => (
                  <motion.div
                    key={bill.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.12 }}
                    onClick={() => { requestNavigation({ type: 'bill', bill }); if (isMobile) setIsCollapsed(true); }}
                    className={cn(
                      'group flex items-center gap-2 px-2 py-2 rounded-control cursor-pointer transition-colors select-none',
                      currentBill?.id === bill.id && activeView === 'editor'
                        ? 'bg-overlay text-textMain'
                        : 'text-textMuted hover:bg-surfaceHigh hover:text-textMain'
                    )}
                  >
                    <FileText className={`w-3.5 h-3.5 shrink-0 ${currentBill?.id === bill.id && activeView === 'editor' && hasUnsavedChanges ? 'text-amber-400/70' : 'text-textFaint'}`} />
                    <span className="truncate text-xs font-medium flex-1">{bill.title}</span>
                    {currentBill?.id === bill.id && activeView === 'editor' && hasUnsavedChanges && (
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0 opacity-80" title="Unsaved changes" />
                    )}
                    <button
                      onClick={(e) => { e.stopPropagation(); deleteBill(bill.id); }}
                      className="flex items-center justify-center w-5 h-5 rounded opacity-0 group-hover:opacity-100 text-danger/60 hover:text-danger hover:bg-danger/15 transition-all shrink-0"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>

              {/* View All History link */}
              <button
                onClick={() => { requestNavigation('history'); if (isMobile) setIsCollapsed(true); }}
                className={cn(
                  'flex items-center gap-2 px-2 py-2 rounded-md text-xs transition-colors w-full mt-0.5',
                  activeView === 'history'
                    ? 'bg-overlay text-textMain font-medium'
                    : 'text-textFaint hover:bg-surfaceHigh hover:text-textMuted'
                )}
              >
                <History className="w-3.5 h-3.5 shrink-0" />
                <span>View All History ({history.length})</span>
              </button>
            </div>
          )}

          {/* Collapsed: history icon */}
          {isCollapsed && (
            <div className="flex justify-center pb-3">
              <button
                onClick={() => requestNavigation('history')}
                title="View All History"
                className={cn(
                  'flex items-center justify-center w-8 h-8 rounded-md transition-colors',
                  activeView === 'history' ? 'bg-overlay text-textMain' : 'text-textMuted hover:bg-surfaceHigh hover:text-textMain'
                )}
              >
                <History className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* ── Bottom nav ───────────────────────────────────────── */}
        <div className={cn(
          'shrink-0 border-t border-border pt-2 pb-3 flex flex-col gap-0.5',
          isCollapsed ? 'px-1.5' : 'px-3'
        )}>
          {/* Collapse / Expand toggle — sits at the top of bottom nav */}
          <button
            onClick={toggleCollapse}
            title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            className={cn(
              'flex items-center gap-2.5 rounded-md transition-colors duration-120 text-textMuted hover:bg-surfaceHigh hover:text-textMain',
              isCollapsed ? 'h-9 w-9 justify-center p-0 mx-auto' : 'h-9 px-2.5 w-full'
            )}
          >
            <span className="shrink-0 flex items-center">
              {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </span>
            {!isCollapsed && <span className="text-sm truncate leading-none">Collapse</span>}
          </button>

          <NavButton
            label="Dashboard"
            icon={<LayoutDashboard className="w-4 h-4" />}
            active={activeView === 'dashboard'}
            onClick={() => { requestNavigation('dashboard'); if (isMobile) setIsCollapsed(true); }}
          />
          <NavButton
            label="Settings"
            icon={<Settings className="w-4 h-4" />}
            active={activeView === 'settings'}
            onClick={() => { requestNavigation('settings'); if (isMobile) setIsCollapsed(true); }}
          />
        </div>

      </motion.div>
    </>
  );
};
