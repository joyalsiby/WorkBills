import React, { useState } from 'react';
import { Trash2, Edit2, Plus, ArrowUpRight, Save, FileCode2, FileDown, Inbox, ChevronDown, ChevronRight, Search, Copy, X, GripVertical } from 'lucide-react';
import { useAppContext, useSetCurrentBillDirty } from '../store/AppContext';
import { cn } from '../lib/utils';
import { toast } from 'sonner';
import { Task } from '../types';
import { TaskForm } from './TaskForm';
import { useHotkey } from '../hooks/useHotkey';
import { Button } from './ui/Button';
import { DatePicker } from './ui/DatePicker';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { motion, AnimatePresence, Reorder } from 'framer-motion';

// Helper: strip HTML and check if description is truly empty
const isDescriptionEmpty = (html: string) => {
  const text = html.replace(/<[^>]*>/g, '').trim();
  return text.length === 0;
};

export const BillEditor: React.FC = () => {
  const { currentBill, settings, saveCurrentBill, deleteBill, hasUnsavedChanges } = useAppContext();
  const setCurrentBill = useSetCurrentBillDirty();
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [originalTaskData, setOriginalTaskData] = useState<Task | null>(null);
  const [pendingValidationError, setPendingValidationError] = useState<string | null>(null);
  const [collapsedTasks, setCollapsedTasks] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');

  const toggleTaskCollapse = (taskId: string) => {
    setCollapsedTasks(prev => {
      const next = new Set(prev);
      next.has(taskId) ? next.delete(taskId) : next.add(taskId);
      return next;
    });
  };

  const addNewTask = () => {
    if (!currentBill) return;
    const newTask: Task = { id: crypto.randomUUID(), name: '', description: '', clickupLink: '', assets: [], costs: [] };
    setCurrentBill({ ...currentBill, tasks: [...currentBill.tasks, newTask] });
    setEditingTaskId(newTask.id);
    setOriginalTaskData(null); // It's a brand new task
  };

  useHotkey('ctrl+s', saveCurrentBill);
  useHotkey('ctrl+n', addNewTask);

  if (!currentBill) return null;

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    setCurrentBill({ ...currentBill, title: e.target.value });

  const handleDateChange = (date: string) => {
    let newTitle = currentBill.title;
    if (newTitle.startsWith('Work Bill - ')) {
      const newDateObj = new Date(date + 'T12:00:00.000Z');
      const dateFormatter = new Intl.DateTimeFormat('en-US', {
        month: 'long', day: 'numeric', year: 'numeric',
      });
      const formattedDate = dateFormatter.format(newDateObj);
      const match = newTitle.match(/^Work Bill - .*?( \(\d+\))?$/);
      if (match) {
        newTitle = `Work Bill - ${formattedDate}${match[1] || ''}`;
      } else {
        newTitle = `Work Bill - ${formattedDate}`;
      }
    }
    setCurrentBill({ ...currentBill, date, title: newTitle });
  };

  const updateTask = (updated: Task) =>
    setCurrentBill({ ...currentBill, tasks: currentBill.tasks.map(t => t.id === updated.id ? updated : t) });

  // addNewTask moved above early return

  const handleEditTask = (task: Task) => {
    setOriginalTaskData(JSON.parse(JSON.stringify(task)));
    setEditingTaskId(task.id);
  };

  const validateAndClose = (forceDiscard = false) => {
    const taskToEdit = currentBill.tasks.find(t => t.id === editingTaskId);
    if (!taskToEdit) {
      setEditingTaskId(null);
      setOriginalTaskData(null);
      return;
    }

    if (forceDiscard) {
      if (!originalTaskData) {
        // Was a new task, delete it
        setCurrentBill({ ...currentBill, tasks: currentBill.tasks.filter(t => t.id !== editingTaskId) });
      } else {
        // Revert to original
        setCurrentBill({ 
          ...currentBill, 
          tasks: currentBill.tasks.map(t => t.id === editingTaskId ? originalTaskData : t) 
        });
      }
      setEditingTaskId(null);
      setOriginalTaskData(null);
      setPendingValidationError(null);
      return;
    }

    // Validation
    if (!taskToEdit.name.trim()) {
      setPendingValidationError('Task name cannot be empty.');
      return;
    }
    const emptyCostItems = taskToEdit.costs.some(c => !c.label.trim() || c.unitCost === 0);
    if (emptyCostItems) {
      setPendingValidationError('All cost items must have a label and a non-zero amount.');
      return;
    }

    setEditingTaskId(null);
    setOriginalTaskData(null);
    setPendingValidationError(null);
  };

  const deleteTask = (id: string) => setCurrentBill({ ...currentBill, tasks: currentBill.tasks.filter(t => t.id !== id) });
  const duplicateTask = (task: Task) => setCurrentBill({ ...currentBill, tasks: [...currentBill.tasks, { ...task, id: crypto.randomUUID(), name: `${task.name} (Copy)` }] });

  const grandTotal = currentBill.tasks.reduce((s, t) => s + t.costs.reduce((cs, c) => cs + c.quantity * c.unitCost, 0), 0);
  const filteredTasks = currentBill.tasks.filter(t =>
    t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (t.description && t.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="flex flex-col gap-8 pb-10">

      {/* ── Bill Header ─────────────────────────────────────────── */}
      <div className="flex flex-col gap-4 pb-6 border-b border-border">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <input
            value={currentBill.title}
            onChange={handleTitleChange}
            className="text-2xl font-bold bg-transparent border-b border-transparent hover:border-borderStrong focus:border-white/50 focus:outline-none transition-colors pb-1 text-textMain placeholder:text-textFaint flex-1 min-w-[200px]"
            placeholder="Bill Title"
          />
          <div className="flex items-center gap-2 shrink-0">
            {currentBill.invoiceNumber && (
              <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-surface border border-border rounded-lg">
                <span className="text-[10px] font-bold text-textFaint uppercase tracking-widest">No.</span>
                <span className="text-xs font-mono font-bold text-textMuted">{currentBill.invoiceNumber}</span>
              </div>
            )}
            {currentBill.tasks.length > 0 && (
              <div className="flex items-center gap-1 text-textMain px-3 py-1.5 bg-surfaceHigh border border-borderStrong rounded-lg">
                <span className="text-xs font-medium text-textMuted">{settings.currencySymbol}</span>
                <span className="text-base font-bold tracking-tight">{grandTotal.toFixed(2)}</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="w-44">
            <DatePicker value={currentBill.date.split('T')[0]} onChange={handleDateChange} />
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap gap-1.5">
          <Button variant="danger" size="sm" icon={<Trash2 className="w-3.5 h-3.5" />}
            onClick={() => { if (window.confirm('Delete this bill? This cannot be undone.')) deleteBill(currentBill.id); }}>
            Delete
          </Button>
          <Button 
            variant="secondary" 
            size="sm" 
            icon={<Save className="w-3.5 h-3.5" />} 
            onClick={() => saveCurrentBill()}
            className={cn(hasUnsavedChanges && "animate-pulsate shadow-[0_0_12px_rgba(255,255,255,0.1)]")}
          >
            Save
          </Button>
          <Button variant="secondary" size="sm" icon={<FileCode2 className="w-3.5 h-3.5" />} onClick={async () => {
            const id = toast.loading('Saving and Exporting HTML…');
            try { 
              await saveCurrentBill();
              await window.ipcRenderer.invoke('export-html', currentBill, settings); 
              toast.success('Exported HTML', { id }); 
            } catch { toast.error('Failed to export HTML', { id }); }
          }}>HTML</Button>
          <Button variant="primary" size="sm" icon={<FileDown className="w-3.5 h-3.5" />} onClick={async () => {
            const id = toast.loading('Saving and Generating PDF…');
            try { 
              await saveCurrentBill();
              await window.ipcRenderer.invoke('export-pdf', currentBill, settings); 
              toast.success('Exported PDF', { id }); 
            } catch { toast.error('Failed to generate PDF', { id }); }
          }}>PDF</Button>
        </div>
      </div>

      {/* ── Tasks section ─────────────────────────────────────────── */}
      <div className="flex flex-col gap-3">
        {/* Sub-header */}
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xs font-bold text-textFaint uppercase tracking-widest">Tasks</h2>
          <div className="flex items-center gap-2 flex-1 max-w-sm justify-end">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-textFaint pointer-events-none" />
              <input
                type="text"
                placeholder="Search tasks…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-8 bg-surfaceHigh border border-borderStrong rounded-control pl-9 pr-3 text-xs text-textMain placeholder:text-textFaint focus:outline-none focus:border-white/40 focus:bg-overlay transition-colors"
              />
            </div>
            <Button size="sm" variant="primary" icon={<Plus className="w-3.5 h-3.5" />} onClick={addNewTask}>Add Task</Button>
          </div>
        </div>

        {/* Empty state */}
        {currentBill.tasks.length === 0 && (
          <div className="py-14 border border-dashed border-border rounded-card flex flex-col items-center gap-3 text-textMuted">
            <Inbox className="w-10 h-10 text-textFaint" />
            <span className="text-sm font-medium text-textMuted">No tasks yet</span>
            <Button variant="secondary" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={addNewTask}>Add First Task</Button>
          </div>
        )}

        {/* Task cards — drag to reorder */}
        <Reorder.Group
          axis="y"
          values={filteredTasks}
          onReorder={(newOrder) => {
            // Merge reordered filtered tasks back into full task list
            const reorderedIds = newOrder.map(t => t.id);
            const nonFiltered = currentBill.tasks.filter(t => !reorderedIds.includes(t.id));
            setCurrentBill({ ...currentBill, tasks: [...newOrder, ...nonFiltered] });
          }}
          className="flex flex-col gap-3"
        >
          {filteredTasks.map(task => {
            const taskTotal = task.costs.reduce((s, c) => s + c.quantity * c.unitCost, 0);
            const isCollapsed = collapsedTasks.has(task.id);

            return (
              <Reorder.Item
                key={task.id}
                value={task}
                className="bg-surfaceHigh border border-border rounded-card overflow-hidden group"
                as="div"
                whileDrag={{ scale: 1.01, boxShadow: '0 8px 32px rgba(0,0,0,0.6)' }}
              >
                {/* Card header */}
                <div
                  className="flex items-center justify-between px-4 py-3 cursor-pointer hover:bg-overlay transition-colors select-none"
                  onClick={() => toggleTaskCollapse(task.id)}
                >
                  <div className="flex items-center gap-2.5 overflow-hidden">
                    {/* Drag handle */}
                    <span
                      className="text-textFaint shrink-0 cursor-grab active:cursor-grabbing"
                      onPointerDown={e => e.stopPropagation()}
                    >
                      <GripVertical className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-textFaint shrink-0 transition-transform">
                      {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </span>
                    <h3 className="text-sm font-semibold text-textMain truncate">{task.name}</h3>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {/* Actions (on hover) */}
                    <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      {[
                        { icon: <Copy className="w-3.5 h-3.5" />, title: 'Duplicate', onClick: () => duplicateTask(task) },
                        { icon: <Edit2 className="w-3.5 h-3.5" />, title: 'Edit', onClick: () => handleEditTask(task) },
                      ].map(({ icon, title, onClick }) => (
                        <button key={title} title={title} onClick={(e) => { e.stopPropagation(); onClick(); }}
                          className="p-1.5 rounded-control text-textMuted hover:text-textMain hover:bg-overlay transition-colors">
                          {icon}
                        </button>
                      ))}
                      <button title="Delete" onClick={(e) => { e.stopPropagation(); deleteTask(task.id); }}
                        className="p-1.5 rounded-control text-danger/60 hover:text-danger hover:bg-danger/15 transition-colors">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Cost badge */}
                    <span className="text-xs font-bold text-textMain bg-overlay px-2.5 py-1.5 rounded-control border border-border min-w-[4rem] text-right shrink-0">
                      {settings.currencySymbol}{taskTotal.toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Expandable body */}
                <AnimatePresence initial={false}>
                  {!isCollapsed && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.18 }}
                      className="overflow-hidden"
                    >
                      <div className="px-4 pb-4 pt-2 flex flex-col gap-3 border-t border-border">
                        {task.description && !isDescriptionEmpty(task.description) && (
                          <div
                            className="text-xs text-textMuted leading-relaxed [&>p]:mb-1.5 [&>ul]:list-disc [&>ul]:ml-4 [&>ol]:list-decimal [&>ol]:ml-4 pt-1"
                            dangerouslySetInnerHTML={{ __html: task.description }}
                          />
                        )}

                        {task.costs.length > 0 && (
                          <div className="flex flex-col gap-1.5 p-3 bg-overlay rounded-lg border border-border">
                            {task.costs.map((cost, idx) => (
                              <div key={idx} className="flex justify-between text-xs">
                                <span className="text-textMain">
                                  {cost.label || 'Item'} <span className="text-textMuted">({cost.quantity} × {settings.currencySymbol}{cost.unitCost})</span>
                                </span>
                                <span className="font-semibold text-textMain">{settings.currencySymbol}{(cost.quantity * cost.unitCost).toFixed(2)}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {task.assets.length > 0 && (
                          <div className="flex flex-col gap-1">
                            <span className="text-[10px] font-bold text-textFaint uppercase tracking-widest">Assets</span>
                            {task.assets.map((asset, idx) =>
                              asset.url
                                ? <a key={idx} href={asset.url} target="_blank" rel="noreferrer" className="text-xs text-textMuted underline hover:text-textMain transition-colors inline-flex items-center gap-1 w-max">
                                  {asset.name || asset.url} <ArrowUpRight className="w-3 h-3" />
                                </a>
                                : <span key={idx} className="text-xs text-textMain">{asset.name || 'Unnamed'}</span>
                            )}
                          </div>
                        )}

                        {task.clickupLink && (
                          <a href={task.clickupLink} target="_blank" rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs text-textMuted hover:text-textMain transition-colors font-medium border-t border-border pt-3 w-max">
                            <ArrowUpRight className="w-3.5 h-3.5" /> ClickUp Task
                          </a>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Reorder.Item>
            );
          })}
        </Reorder.Group>

        {/* Grand total */}
        {currentBill.tasks.length > 0 && (
          <div className="flex items-center justify-between px-4 py-4 mt-2 bg-surfaceHigh border border-border rounded-card">
            <span className="text-sm font-semibold text-textMain">Grand Total</span>
            <div className="flex items-baseline gap-1">
              <span className="text-sm text-textMuted font-medium">{settings.currencySymbol}</span>
              <span className="text-2xl font-bold text-textMain tracking-tight">{grandTotal.toFixed(2)}</span>
            </div>
          </div>
        )}
      </div>

      {/* ── Edit task modal ────────────────────────────────────── */}
      <AnimatePresence>
        {editingTaskId && (() => {
          const taskToEdit = currentBill?.tasks.find(t => t.id === editingTaskId);
          if (!taskToEdit) return null;
          return (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
               transition={{ duration: 0.15 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/50 backdrop-blur-sm"
              onMouseDown={(e) => { if (e.target === e.currentTarget) validateAndClose(false); }}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 16 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 16 }}
                transition={{ duration: 0.18 }}
                className="bg-surface border border-borderStrong rounded-card shadow-pop w-full max-w-2xl max-h-[90vh] flex flex-col"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
                  <h3 className="text-sm font-semibold text-textMain">Editing Task</h3>
                  <button onClick={() => validateAndClose(false)}
                    className="p-1.5 rounded-control text-textMuted hover:text-textMain hover:bg-overlay transition-colors">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="overflow-y-auto px-5 py-5 flex-grow-0 custom-scrollbar">
                  <TaskForm task={taskToEdit!} onUpdate={updateTask} currencySymbol={settings.currencySymbol} />
                </div>

                <div className="flex justify-end px-5 py-4 border-t border-border shrink-0">
                  <Button onClick={() => validateAndClose(false)} variant="primary" size="md">Done Editing</Button>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      <ConfirmDialog
        isOpen={!!pendingValidationError}
        title="Validation Error"
        description={pendingValidationError || ''}
        confirmText="Fix It"
        cancelText="Discard Task/Changes"
        onConfirm={() => setPendingValidationError(null)}
        onCancel={() => validateAndClose(true)}
        destructive
      />
    </div>
  );
};
