import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bookmark,
  Copy,
  Edit2,
  Paperclip,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useAppContext } from "../store/AppContext";
import {
  Task,
  TaskTemplate,
  computeTaskTotal,
  computeTemplateTotal,
} from "../types";
import { formatCurrencyAmount } from "../utils/invoiceMeta";
import { renderRichDescriptionHtml } from "../utils/richMarkdown";
import { isModalDialogOpen } from "../hooks/useHotkey";
import { ORVEN_EASE } from "../utils/motion";
import { TaskForm } from "./TaskForm";
import {
  ActionButton,
  ConfirmModal,
  EmptyStateBox,
  FormulaBadge,
  IconActionButton,
  OrvenDialog,
  OrvenInput,
  OrvenSubpanel,
  SectionHeader,
  StatusPill,
  SurfaceCard,
} from "./ui/OrvenUI";

const isDescriptionEmpty = (html: string) =>
  html.replace(/<[^>]*>/g, "").trim().length === 0;

function stripHtmlText(html: string): string {
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

export const TaskTemplatesView: React.FC = () => {
  const {
    settings,
    saveTaskTemplate,
    deleteTaskTemplate,
    duplicateTaskTemplate,
  } = useAppContext();

  const [searchQuery, setSearchQuery] = useState("");
  const [editingDraft, setEditingDraft] = useState<Task | null>(null);
  const [editingOriginalKey, setEditingOriginalKey] = useState<string | null>(
    null
  );
  const [validationError, setValidationError] = useState<string | null>(null);
  const [nestedDialogOpen, setNestedDialogOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<TaskTemplate | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        !e.altKey &&
        !e.shiftKey &&
        e.key.toLowerCase() === "f" &&
        !editingDraft &&
        !pendingDelete &&
        !isModalDialogOpen()
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editingDraft, pendingDelete]);

  const sym = settings.currencySymbol || "$";
  const templates = useMemo(
    () => settings.taskTemplates || [],
    [settings.taskTemplates]
  );

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return templates;
    return templates.filter((tpl) => {
      const nameMatch = tpl.name.toLowerCase().includes(q);
      const descMatch = stripHtmlText(tpl.description || "")
        .toLowerCase()
        .includes(q);
      const costMatch = (tpl.costs || []).some((c) =>
        (c.label || "").toLowerCase().includes(q)
      );
      const assetMatch = (tpl.assets || []).some(
        (a) =>
          (a.name || "").toLowerCase().includes(q) ||
          (a.url || "").toLowerCase().includes(q)
      );
      return nameMatch || descMatch || costMatch || assetMatch;
    });
  }, [templates, searchQuery]);

  const openCreateModal = () => {
    setEditingOriginalKey(null);
    setValidationError(null);
    setEditingDraft({
      id: crypto.randomUUID(),
      name: "",
      description: "",
      costs: [],
      assets: [],
    });
  };

  const openEditModal = (tpl: TaskTemplate) => {
    setEditingOriginalKey(tpl.id || tpl.name);
    setValidationError(null);
    setEditingDraft({
      id: tpl.id || crypto.randomUUID(),
      name: tpl.name,
      description: tpl.description || "",
      costs: (tpl.costs || []).map((c) => ({
        ...c,
        id: c.id || crypto.randomUUID(),
      })),
      assets: (tpl.assets || []).map((a) => ({
        ...a,
        id: a.id || crypto.randomUUID(),
      })),
    });
  };

  const closeEditor = () => {
    setEditingDraft(null);
    setEditingOriginalKey(null);
    setValidationError(null);
  };

  const handleSaveTemplate = async () => {
    if (!editingDraft) return;
    if (!editingDraft.name.trim()) {
      setValidationError("Template name cannot be empty.");
      return;
    }
    const invalidCost = editingDraft.costs.some(
      (c) => !c.label.trim() || c.unitCost === 0
    );
    if (invalidCost) {
      setValidationError(
        "All cost items must have a label and a non-zero unit cost."
      );
      return;
    }

    await saveTaskTemplate(
      {
        id: editingDraft.id,
        name: editingDraft.name.trim(),
        description: editingDraft.description || "",
        costs: editingDraft.costs,
        assets: editingDraft.assets,
      },
      editingOriginalKey || undefined
    );
    closeEditor();
  };

  return (
    <div className="fl-stack">
      {/* Header & Search Card */}
      <SurfaceCard className="space-y-3">
        <SectionHeader
          icon={<Bookmark className="w-4 h-4" />}
          title="Task Templates"
          description="Reusable deliverables with saved notes, cost breakdowns, rates, and asset links. Load any template in one click inside the Task Editor."
          badge={
            <StatusPill tone="emerald">
              <span className="tabular-nums">
                {templates.length}{" "}
                {templates.length === 1 ? "template" : "templates"}
              </span>
            </StatusPill>
          }
          actions={
            <ActionButton
              variant="pearl"
              size="md"
              onClick={openCreateModal}
              tooltip="Create a new reusable task template"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Template</span>
            </ActionButton>
          }
        />

        {templates.length > 0 && (
          <OrvenInput
            size="md"
            inputRef={searchRef}
            leftIcon={<Search className="w-3.5 h-3.5" />}
            placeholder="Search templates by name, notes, line items, or assets (Ctrl+F)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onClear={() => setSearchQuery("")}
          />
        )}
      </SurfaceCard>

      {/* Template Cards Grid */}
      <AnimatePresence mode="wait" initial={false}>
        {filteredTemplates.length === 0 ? (
          <motion.div
            key="templates-empty"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15, ease: ORVEN_EASE }}
          >
            <SurfaceCard>
              <EmptyStateBox
                icon={<Bookmark className="w-5 h-5" />}
                title={
                  templates.length === 0
                    ? "No task templates yet"
                    : `No templates matching "${searchQuery}"`
                }
                subtitle={
                  templates.length === 0
                    ? "Create recurring deliverable blueprints with itemized rates, notes, and links — or click Save as Template inside any task."
                    : "Try another keyword or clear your search filter."
                }
                action={
                  templates.length === 0 ? (
                    <ActionButton
                      variant="pearl"
                      size="md"
                      onClick={openCreateModal}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Create First Template
                    </ActionButton>
                  ) : (
                    <ActionButton
                      variant="glass"
                      size="sm"
                      onClick={() => setSearchQuery("")}
                    >
                      Clear Search
                    </ActionButton>
                  )
                }
              />
            </SurfaceCard>
          </motion.div>
        ) : (
          <motion.div
            key="templates-grid"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14, ease: ORVEN_EASE }}
            className="grid grid-cols-1 lg:grid-cols-2 fl-grid-gap"
          >
            {filteredTemplates.map((tpl) => {
              const key = tpl.id || tpl.name;
              const costs = tpl.costs || [];
              const assets = tpl.assets || [];
              const total = computeTemplateTotal(tpl);
              const hasDesc = !isDescriptionEmpty(tpl.description || "");

              return (
                <SurfaceCard
                  key={key}
                  className="flex flex-col justify-between gap-3 group"
                >
                  <div
                    onDoubleClick={() => openEditModal(tpl)}
                    className="space-y-2.5 min-w-0"
                  >
                    {/* Header Row */}
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-w-0 flex-1 space-y-1">
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-white break-words">
                          {tpl.name}
                        </h3>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusPill tone="neutral">
                            {costs.length}{" "}
                            {costs.length === 1 ? "cost item" : "cost items"}
                          </StatusPill>
                          {assets.length > 0 && (
                            <StatusPill tone="sky">
                              <Paperclip className="w-3 h-3" />
                              <span>
                                {assets.length}{" "}
                                {assets.length === 1 ? "asset" : "assets"}
                              </span>
                            </StatusPill>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {costs.length > 0 && (
                          <span className="px-2 py-1 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-bold tabular-nums">
                            {formatCurrencyAmount(total, sym)}
                          </span>
                        )}
                        <IconActionButton
                          size="sm"
                          tooltip="Duplicate template"
                          onClick={() => duplicateTaskTemplate(tpl)}
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </IconActionButton>
                        <IconActionButton
                          size="sm"
                          tooltip="Edit template (or double-click card)"
                          onClick={() => openEditModal(tpl)}
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </IconActionButton>
                        <IconActionButton
                          size="sm"
                          variant="danger"
                          tooltip="Delete template"
                          onClick={() => setPendingDelete(tpl)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </IconActionButton>
                      </div>
                    </div>

                    {/* Description Preview */}
                    {hasDesc && (
                      <div
                        className="orven-rich-content text-xs text-slate-600 dark:text-zinc-300 leading-relaxed line-clamp-3"
                        dangerouslySetInnerHTML={{
                          __html: renderRichDescriptionHtml(tpl.description),
                        }}
                      />
                    )}

                    {/* Cost Breakdown Preview */}
                    {costs.length > 0 && (
                      <OrvenSubpanel className="!p-2.5 space-y-1">
                        {costs.slice(0, 4).map((cost) => (
                          <div
                            key={cost.id}
                            className="flex items-center justify-between gap-2 text-xs tabular-nums"
                          >
                            <span className="text-slate-700 dark:text-zinc-200 truncate">
                              {cost.label || "Line item"}{" "}
                              <span className="text-slate-400 dark:text-zinc-500">
                                ({cost.quantity}
                                {cost.unit ? ` ${cost.unit}` : ""} x{" "}
                                {formatCurrencyAmount(cost.unitCost, sym)})
                              </span>
                            </span>
                            <span className="font-semibold text-slate-900 dark:text-white shrink-0">
                              {formatCurrencyAmount(
                                (cost.quantity || 0) * (cost.unitCost || 0),
                                sym
                              )}
                            </span>
                          </div>
                        ))}
                        {costs.length > 4 && (
                          <div className="text-[0.6875rem] text-slate-400 dark:text-zinc-500 pt-0.5">
                            +{costs.length - 4} more line{" "}
                            {costs.length - 4 === 1 ? "item" : "items"}
                          </div>
                        )}
                      </OrvenSubpanel>
                    )}

                    {!hasDesc && costs.length === 0 && assets.length === 0 && (
                      <p className="text-xs text-slate-400 dark:text-zinc-500">
                        Title-only template. Click Edit to add notes, cost breakdown, or asset links.
                      </p>
                    )}
                  </div>
                </SurfaceCard>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Create / Edit Task Template Dialog */}
      <OrvenDialog
        open={Boolean(editingDraft)}
        closeOnEscape={!validationError && !nestedDialogOpen}
        onClose={closeEditor}
        title={editingOriginalKey ? "Edit Task Template" : "New Task Template"}
        subtitle="Configure reusable notes, cost breakdown line items (with inline math), and deliverable asset links."
        icon={<Bookmark className="w-4 h-4" />}
        maxWidthClass="max-w-4xl"
        headerBadge={
          editingDraft ? (
            <StatusPill tone="emerald">
              <span className="tabular-nums font-semibold">
                {formatCurrencyAmount(computeTaskTotal(editingDraft), sym)}
              </span>
            </StatusPill>
          ) : undefined
        }
        footerLeft={
          editingDraft ? (
            <FormulaBadge
              expression={`${editingDraft.costs.length} cost ${
                editingDraft.costs.length === 1 ? "item" : "items"
              }, ${editingDraft.assets.length} ${
                editingDraft.assets.length === 1 ? "asset" : "assets"
              }`}
              result={formatCurrencyAmount(computeTaskTotal(editingDraft), sym)}
            />
          ) : undefined
        }
        footerRight={
          <>
            <ActionButton variant="glass" size="md" onClick={closeEditor}>
              Cancel
            </ActionButton>
            <ActionButton
              variant="pearl"
              size="md"
              onClick={handleSaveTemplate}
            >
              {editingOriginalKey ? "Save Template" : "Create Template"}
            </ActionButton>
          </>
        }
      >
        {editingDraft && (
          <TaskForm
            mode="template"
            task={editingDraft}
            onUpdate={setEditingDraft}
            currencySymbol={sym}
            showErrors={Boolean(validationError)}
            onNestedDialogChange={setNestedDialogOpen}
          />
        )}
      </OrvenDialog>

      {/* Validation Error Modal */}
      <ConfirmModal
        open={Boolean(validationError)}
        title="Incomplete Template Details"
        description={validationError || ""}
        confirmLabel="Fix It"
        cancelLabel="Discard Changes"
        tone="pearl"
        onConfirm={() => setValidationError(null)}
        onCancel={closeEditor}
      />

      {/* Delete Template Confirmation Modal */}
      <ConfirmModal
        open={Boolean(pendingDelete)}
        title={pendingDelete ? `Delete template "${pendingDelete.name}"?` : ""}
        description="This removes the reusable template from your workspace. Existing bills that already used it will not be affected."
        confirmLabel="Delete Template"
        cancelLabel="Cancel"
        tone="danger"
        onConfirm={() => {
          if (pendingDelete) {
            deleteTaskTemplate(pendingDelete.id || pendingDelete.name);
          }
          setPendingDelete(null);
        }}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
};
