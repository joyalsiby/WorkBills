import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Copy,
  Edit2,
  FileCode2,
  FileDown,
  FileEdit,
  GripVertical,
  Inbox,
  Plus,
  Save,
  Search,
  Trash2,
} from "lucide-react";
import { motion, AnimatePresence, Reorder } from "framer-motion";
import {
  useAppContext,
  useSetCurrentBillDirty,
} from "../store/AppContext";
import { Task, computeBillTotal, computeTaskTotal } from "../types";
import { backendService } from "../services/backend";
import { TaskForm } from "./TaskForm";
import { useHotkey } from "../hooks/useHotkey";
import {
  ActionButton,
  ConfirmModal,
  EmptyStateBox,
  FormulaBadge,
  IconActionButton,
  OrvenDatePicker,
  OrvenDialog,
  OrvenInput,
  SectionHeader,
  StatusPill,
  SurfaceCard,
} from "./ui/OrvenUI";

const isDescriptionEmpty = (html: string) => {
  const text = html.replace(/<[^>]*>/g, "").trim();
  return text.length === 0;
};

export const BillEditor: React.FC = () => {
  const {
    currentBill,
    settings,
    saveCurrentBill,
    deleteBill,
    hasUnsavedChanges,
    showToast,
  } = useAppContext();
  const setCurrentBill = useSetCurrentBillDirty();

  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [originalTaskData, setOriginalTaskData] = useState<Task | null>(null);
  const [pendingValidationError, setPendingValidationError] = useState<
    string | null
  >(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [collapsedTasks, setCollapsedTasks] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [exporting, setExporting] = useState<"html" | "pdf" | null>(null);
  const taskSearchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f" && !editingTaskId) {
        e.preventDefault();
        taskSearchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editingTaskId]);

  const toggleTaskCollapse = (taskId: string) => {
    setCollapsedTasks((prev) => {
      const next = new Set(prev);
      if (next.has(taskId)) next.delete(taskId);
      else next.add(taskId);
      return next;
    });
  };

  const allCollapsed =
    Boolean(currentBill?.tasks.length) &&
    currentBill!.tasks.every((t) => collapsedTasks.has(t.id));

  const toggleCollapseAll = () => {
    if (!currentBill) return;
    if (allCollapsed) {
      setCollapsedTasks(new Set());
    } else {
      setCollapsedTasks(new Set(currentBill.tasks.map((t) => t.id)));
    }
  };

  const addNewTask = () => {
    if (!currentBill) return;
    const newTask: Task = {
      id: crypto.randomUUID(),
      name: "",
      description: "",
      clickupLink: "",
      assets: [],
      costs: [],
    };
    setCurrentBill({ ...currentBill, tasks: [...currentBill.tasks, newTask] });
    setEditingTaskId(newTask.id);
    setOriginalTaskData(null);
  };

  useHotkey("ctrl+s", () => {
    saveCurrentBill();
  });
  useHotkey("ctrl+n", () => {
    if (!editingTaskId) addNewTask();
  });

  if (!currentBill) return null;

  const sym = settings.currencySymbol || "$";

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    setCurrentBill({ ...currentBill, title: e.target.value });

  const handleDateChange = (date: string) => {
    let newTitle = currentBill.title;
    if (newTitle.startsWith("Work Bill - ")) {
      const newDateObj = new Date(date + "T12:00:00.000Z");
      const formattedDate = new Intl.DateTimeFormat("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      }).format(newDateObj);
      const match = newTitle.match(/^Work Bill - .*?( \(\d+\))?$/);
      if (match) {
        newTitle = `Work Bill - ${formattedDate}${match[1] || ""}`;
      } else {
        newTitle = `Work Bill - ${formattedDate}`;
      }
    }
    setCurrentBill({
      ...currentBill,
      date: `${date}T12:00:00.000Z`,
      title: newTitle,
    });
  };

  const updateTask = (updated: Task) =>
    setCurrentBill({
      ...currentBill,
      tasks: currentBill.tasks.map((t) => (t.id === updated.id ? updated : t)),
    });

  const handleEditTask = (task: Task) => {
    setOriginalTaskData(JSON.parse(JSON.stringify(task)));
    setEditingTaskId(task.id);
  };

  const validateAndClose = (forceDiscard = false) => {
    const taskToEdit = currentBill.tasks.find((t) => t.id === editingTaskId);
    if (!taskToEdit) {
      setEditingTaskId(null);
      setOriginalTaskData(null);
      return;
    }

    if (forceDiscard) {
      if (!originalTaskData) {
        setCurrentBill({
          ...currentBill,
          tasks: currentBill.tasks.filter((t) => t.id !== editingTaskId),
        });
      } else {
        setCurrentBill({
          ...currentBill,
          tasks: currentBill.tasks.map((t) =>
            t.id === editingTaskId ? originalTaskData : t
          ),
        });
      }
      setEditingTaskId(null);
      setOriginalTaskData(null);
      setPendingValidationError(null);
      return;
    }

    if (!taskToEdit.name.trim()) {
      setPendingValidationError("Task name cannot be empty.");
      return;
    }
    const emptyCostItems = taskToEdit.costs.some(
      (c) => !c.label.trim() || c.unitCost === 0
    );
    if (emptyCostItems) {
      setPendingValidationError(
        "All cost items must have a label and a non-zero unit cost."
      );
      return;
    }

    setEditingTaskId(null);
    setOriginalTaskData(null);
    setPendingValidationError(null);
  };

  const deleteTask = (id: string) =>
    setCurrentBill({
      ...currentBill,
      tasks: currentBill.tasks.filter((t) => t.id !== id),
    });

  const duplicateTask = (task: Task) =>
    setCurrentBill({
      ...currentBill,
      tasks: [
        ...currentBill.tasks,
        {
          ...JSON.parse(JSON.stringify(task)),
          id: crypto.randomUUID(),
          name: `${task.name} (Copy)`,
        },
      ],
    });

  const handleExport = async (format: "html" | "pdf") => {
    setExporting(format);
    try {
      await saveCurrentBill();
      const result =
        format === "pdf"
          ? await backendService.exportPdf(currentBill, settings)
          : await backendService.exportHtml(currentBill, settings);
      if (!result.canceled) {
        showToast(
          format === "pdf"
            ? "Exported PDF successfully."
            : "Exported HTML successfully."
        );
      }
    } catch {
      showToast(`Failed to export ${format.toUpperCase()}.`);
    } finally {
      setExporting(null);
    }
  };

  const grandTotal = computeBillTotal(currentBill);
  const filteredTasks = currentBill.tasks.filter(
    (t) =>
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.description &&
        t.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const taskBeingEdited = editingTaskId
    ? currentBill.tasks.find((t) => t.id === editingTaskId) || null
    : null;

  return (
    <div className="fl-stack">
      {/* Bill Metadata & Action Header Card */}
      <SurfaceCard className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex-1 min-w-[240px] space-y-2">
            <input
              value={currentBill.title}
              onChange={handleTitleChange}
              placeholder="Bill Title"
              className="w-full text-xl sm:text-2xl font-bold tracking-tight bg-transparent text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-600 border-b border-transparent hover:border-slate-300 dark:hover:border-white/[0.12] focus:border-emerald-500/60 focus:outline-none pb-1 transition-colors"
            />
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="w-44">
                <OrvenDatePicker
                  size="sm"
                  value={currentBill.date.split("T")[0]}
                  onChange={handleDateChange}
                  ariaLabel="Bill date"
                />
              </div>
              {currentBill.invoiceNumber && (
                <StatusPill tone="neutral">
                  <span className="font-mono text-[11px]">
                    {currentBill.invoiceNumber}
                  </span>
                </StatusPill>
              )}
              {hasUnsavedChanges && (
                <StatusPill tone="amber" dot>
                  Unsaved
                </StatusPill>
              )}
            </div>
          </div>

          <div className="flex flex-col items-end gap-1 shrink-0">
            <span className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
              Grand Total
            </span>
            <div className="fl-metric font-bold tabular-nums text-slate-900 dark:text-white">
              {sym}
              {grandTotal.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </div>
          </div>
        </div>

        {/* Action Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200/70 dark:border-white/[0.06]">
          <ActionButton
            variant="danger"
            size="sm"
            onClick={() => setConfirmDeleteOpen(true)}
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Bill</span>
          </ActionButton>

          <div className="flex flex-wrap items-center gap-2">
            <ActionButton
              variant={hasUnsavedChanges ? "emerald" : "glass"}
              size="md"
              onClick={() => saveCurrentBill()}
              title="Save Bill (Ctrl+S)"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save</span>
            </ActionButton>
            <ActionButton
              variant="glass"
              size="md"
              disabled={exporting !== null}
              onClick={() => handleExport("html")}
            >
              <FileCode2 className="w-3.5 h-3.5" />
              <span>{exporting === "html" ? "Exporting..." : "Export HTML"}</span>
            </ActionButton>
            <ActionButton
              variant="pearl"
              size="md"
              disabled={exporting !== null}
              onClick={() => handleExport("pdf")}
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>{exporting === "pdf" ? "Generating..." : "Export PDF"}</span>
            </ActionButton>
          </div>
        </div>
      </SurfaceCard>

      {/* Tasks Section */}
      <div className="fl-stack">
        <SectionHeader
          title="Deliverables & Tasks"
          badge={
            <StatusPill tone="neutral">
              {currentBill.tasks.length}{" "}
              {currentBill.tasks.length === 1 ? "task" : "tasks"}
            </StatusPill>
          }
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {currentBill.tasks.length > 1 && (
                <ActionButton
                  variant="glass"
                  size="sm"
                  onClick={toggleCollapseAll}
                  title={allCollapsed ? "Expand all tasks" : "Collapse all tasks"}
                >
                  {allCollapsed ? (
                    <ChevronsUpDown className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronsDownUp className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">
                    {allCollapsed ? "Expand All" : "Collapse All"}
                  </span>
                </ActionButton>
              )}
              <OrvenInput
                size="sm"
                inputRef={taskSearchRef}
                leftIcon={<Search className="w-3.5 h-3.5" />}
                placeholder="Filter tasks (Ctrl+F)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onClear={() => setSearchQuery("")}
                containerClassName="w-48 sm:w-56"
              />
              <ActionButton
                variant="pearl"
                size="md"
                onClick={addNewTask}
                title="Add Task (Ctrl+N)"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Task</span>
              </ActionButton>
            </div>
          }
        />

        {currentBill.tasks.length === 0 ? (
          <SurfaceCard>
            <EmptyStateBox
              icon={<Inbox className="w-5 h-5" />}
              title="No tasks added yet"
              subtitle="Add tasks with rich notes, cost line items, ClickUp links, and deliverable assets."
              action={
                <ActionButton
                  variant="pearl"
                  size="md"
                  onClick={addNewTask}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add First Task
                </ActionButton>
              }
            />
          </SurfaceCard>
        ) : filteredTasks.length === 0 ? (
          <SurfaceCard>
            <EmptyStateBox
              icon={<Search className="w-5 h-5" />}
              title={`No tasks matching "${searchQuery}"`}
              subtitle="Try a different keyword or clear the filter to see all deliverables."
              action={
                <ActionButton
                  variant="glass"
                  size="sm"
                  onClick={() => setSearchQuery("")}
                >
                  Clear Filter
                </ActionButton>
              }
            />
          </SurfaceCard>
        ) : (
          <Reorder.Group
            axis="y"
            values={filteredTasks}
            onReorder={(newOrder) => {
              const reorderedIds = newOrder.map((t) => t.id);
              const nonFiltered = currentBill.tasks.filter(
                (t) => !reorderedIds.includes(t.id)
              );
              setCurrentBill({
                ...currentBill,
                tasks: [...newOrder, ...nonFiltered],
              });
            }}
            className="fl-stack"
          >
            {filteredTasks.map((task) => {
              const taskTotal = computeTaskTotal(task);
              const isCollapsed = collapsedTasks.has(task.id);

              return (
                <Reorder.Item
                  key={task.id}
                  value={task}
                  as="div"
                  whileDrag={{
                    scale: 1.01,
                    boxShadow: "0 16px 40px rgba(0,0,0,0.45)",
                  }}
                  className="orven-card rounded-2xl overflow-hidden group"
                >
                  <div
                    className="flex items-center justify-between gap-3 px-4 py-3 cursor-pointer hover:bg-slate-100/70 dark:hover:bg-white/[0.03] transition-colors select-none"
                    onClick={() => toggleTaskCollapse(task.id)}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      handleEditTask(task);
                    }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="text-slate-400 dark:text-zinc-600 shrink-0 cursor-grab active:cursor-grabbing hover:text-slate-700 dark:hover:text-zinc-300"
                        onPointerDown={(e) => e.stopPropagation()}
                        title="Drag to reorder"
                      >
                        <GripVertical className="w-3.5 h-3.5" />
                      </span>
                      <span className="text-slate-400 dark:text-zinc-500 shrink-0">
                        {isCollapsed ? (
                          <ChevronRight className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </span>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {task.name || "Untitled Task"}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="flex items-center gap-0.5 opacity-70 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                        <IconActionButton
                          size="sm"
                          title="Duplicate task"
                          onClick={(e) => {
                            e.stopPropagation();
                            duplicateTask(task);
                          }}
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </IconActionButton>
                        <IconActionButton
                          size="sm"
                          title="Edit task"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEditTask(task);
                          }}
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </IconActionButton>
                        <IconActionButton
                          size="sm"
                          variant="danger"
                          title="Delete task"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteTask(task.id);
                          }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </IconActionButton>
                      </div>

                      <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-bold tabular-nums min-w-[4.5rem] text-right">
                        {sym}
                        {taskTotal.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <AnimatePresence initial={false}>
                    {!isCollapsed && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.16 }}
                        className="overflow-hidden"
                      >
                        <div className="px-4 pb-4 pt-3 space-y-3 border-t border-slate-200/70 dark:border-white/[0.06]">
                          {task.description &&
                            !isDescriptionEmpty(task.description) && (
                              <div
                                className="text-xs sm:text-[13px] text-slate-600 dark:text-zinc-300 leading-relaxed [&>p]:mb-1.5 [&>ul]:list-disc [&>ul]:ml-4 [&>ol]:list-decimal [&>ol]:ml-4 [&_a]:text-emerald-600 dark:[&_a]:text-emerald-400 [&_a]:underline"
                                dangerouslySetInnerHTML={{
                                  __html: task.description,
                                }}
                              />
                            )}

                          {task.costs.length > 0 && (
                            <div className="orven-subpanel rounded-xl p-3 space-y-1.5">
                              {task.costs.map((cost) => (
                                <div
                                  key={cost.id}
                                  className="flex items-center justify-between gap-2 text-xs tabular-nums"
                                >
                                  <span className="text-slate-800 dark:text-zinc-200 font-medium">
                                    {cost.label || "Item"}{" "}
                                    <span className="text-slate-500 dark:text-zinc-400 font-normal">
                                      ({cost.quantity} × {sym}
                                      {cost.unitCost})
                                    </span>
                                  </span>
                                  <span className="font-semibold text-slate-900 dark:text-white">
                                    {sym}
                                    {(cost.quantity * cost.unitCost).toFixed(2)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}

                          {task.assets.length > 0 && (
                            <div className="space-y-1">
                              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                                Assets
                              </div>
                              <div className="flex flex-wrap gap-2">
                                {task.assets.map((asset) =>
                                  asset.url ? (
                                    <button
                                      key={asset.id}
                                      type="button"
                                      onClick={() =>
                                        backendService.openExternalUrl(asset.url)
                                      }
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-white/[0.05] text-xs text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/15 transition-colors cursor-pointer"
                                    >
                                      <span>{asset.name || asset.url}</span>
                                      <ArrowUpRight className="w-3 h-3" />
                                    </button>
                                  ) : (
                                    <StatusPill key={asset.id} tone="neutral">
                                      {asset.name || "Unnamed"}
                                    </StatusPill>
                                  )
                                )}
                              </div>
                            </div>
                          )}

                          {task.clickupLink && (
                            <div className="pt-2 border-t border-slate-200/70 dark:border-white/[0.05]">
                              <button
                                type="button"
                                onClick={() =>
                                  backendService.openExternalUrl(
                                    task.clickupLink
                                  )
                                }
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                              >
                                <ArrowUpRight className="w-3.5 h-3.5" />
                                <span>Open ClickUp Task</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Reorder.Item>
              );
            })}
          </Reorder.Group>
        )}

        {currentBill.tasks.length > 0 && (
          <SurfaceCard className="flex items-center justify-between gap-4">
            <span className="text-sm font-semibold text-slate-700 dark:text-zinc-200">
              Total Billed ({currentBill.tasks.length}{" "}
              {currentBill.tasks.length === 1 ? "task" : "tasks"})
            </span>
            <span className="fl-metric font-bold tabular-nums text-slate-900 dark:text-white">
              {sym}
              {grandTotal.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
          </SurfaceCard>
        )}
      </div>

      {/* Edit / New Task Orven Dialog */}
      <OrvenDialog
        open={Boolean(taskBeingEdited)}
        closeOnEscape={!pendingValidationError}
        onClose={() => validateAndClose(false)}
        title={originalTaskData ? "Edit Task" : "New Task"}
        subtitle="Configure deliverables, rich notes, asset links, and itemized rates (inline math supported)."
        icon={<FileEdit className="w-4 h-4" />}
        headerBadge={
          taskBeingEdited ? (
            <StatusPill tone="emerald">
              <span className="tabular-nums font-semibold">
                {sym}
                {computeTaskTotal(taskBeingEdited).toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </span>
            </StatusPill>
          ) : undefined
        }
        footerLeft={
          taskBeingEdited ? (
            <FormulaBadge
              expression={`${taskBeingEdited.costs.length} cost ${
                taskBeingEdited.costs.length === 1 ? "item" : "items"
              } · ${taskBeingEdited.assets.length} ${
                taskBeingEdited.assets.length === 1 ? "asset" : "assets"
              }`}
              result={`${sym}${computeTaskTotal(taskBeingEdited).toFixed(2)}`}
            />
          ) : undefined
        }
        footerRight={
          <>
            <ActionButton
              variant="glass"
              size="md"
              onClick={() => validateAndClose(true)}
            >
              Cancel
            </ActionButton>
            <ActionButton
              variant="pearl"
              size="md"
              onClick={() => validateAndClose(false)}
            >
              {originalTaskData ? "Save Task" : "Add Task"}
            </ActionButton>
          </>
        }
      >
        {taskBeingEdited && (
          <TaskForm
            task={taskBeingEdited}
            onUpdate={updateTask}
            currencySymbol={sym}
            showErrors={Boolean(pendingValidationError)}
          />
        )}
      </OrvenDialog>

      {/* Validation Error Modal */}
      <ConfirmModal
        open={Boolean(pendingValidationError)}
        title="Incomplete Task Details"
        description={pendingValidationError || ""}
        confirmLabel="Fix It"
        cancelLabel="Discard Changes"
        tone="pearl"
        onConfirm={() => setPendingValidationError(null)}
        onCancel={() => validateAndClose(true)}
      />

      {/* Delete Bill Confirmation Modal */}
      <ConfirmModal
        open={confirmDeleteOpen}
        title={`Delete "${currentBill.title}"?`}
        description="This bill will be removed from your storage folder. You can immediately Undo from the notification banner if needed."
        confirmLabel="Delete Bill"
        cancelLabel="Cancel"
        tone="danger"
        onConfirm={() => {
          setConfirmDeleteOpen(false);
          deleteBill(currentBill.id);
        }}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
};
