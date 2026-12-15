import React, { useState } from "react";
import {
  BookmarkPlus,
  Calculator,
  Link2,
  Paperclip,
  Plus,
  Trash2,
} from "lucide-react";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import { Asset, CostItem, Task, TaskTemplate, computeTaskTotal } from "../types";
import { useAppContext } from "../store/AppContext";
import { evaluateInlineMath } from "../utils/mathEval";
import { COST_UNIT_PRESETS } from "../utils/invoiceMeta";
import {
  ActionButton,
  FormulaBadge,
  IconActionButton,
  OrvenInput,
  OrvenSelect,
  OrvenSubpanel,
  StatusPill,
} from "./ui/OrvenUI";

interface TaskFormProps {
  task: Task;
  onUpdate: (updatedTask: Task) => void;
  currencySymbol: string;
  showErrors?: boolean;
}

export const TaskForm: React.FC<TaskFormProps> = ({
  task,
  onUpdate,
  currencySymbol,
  showErrors = false,
}) => {
  const { settings, updateSettings, showToast } = useAppContext();

  // Keep raw text drafts per cost item so users can type inline math expressions like "45 * 2"
  const [rateDrafts, setRateDrafts] = useState<Record<string, string>>({});
  const [qtyDrafts, setQtyDrafts] = useState<Record<string, string>>({});

  const addCostItem = () =>
    onUpdate({
      ...task,
      costs: [
        ...task.costs,
        { id: crypto.randomUUID(), label: "", quantity: 1, unitCost: 0 },
      ],
    });

  const updateCostItem = (
    id: string,
    field: keyof CostItem,
    value: string | number
  ) =>
    onUpdate({
      ...task,
      costs: task.costs.map((c) => (c.id === id ? { ...c, [field]: value } : c)),
    });

  const removeCostItem = (id: string) => {
    setRateDrafts((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setQtyDrafts((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    onUpdate({ ...task, costs: task.costs.filter((c) => c.id !== id) });
  };

  const addAsset = () =>
    onUpdate({
      ...task,
      assets: [...task.assets, { id: crypto.randomUUID(), name: "", url: "" }],
    });

  const updateAsset = (id: string, field: keyof Asset, value: string) =>
    onUpdate({
      ...task,
      assets: task.assets.map((a) =>
        a.id === id ? { ...a, [field]: value } : a
      ),
    });

  const removeAsset = (id: string) =>
    onUpdate({ ...task, assets: task.assets.filter((a) => a.id !== id) });

  const taskTotal = computeTaskTotal(task);

  const saveAsTemplate = () => {
    if (!task.name.trim()) {
      showToast("Enter a task name before saving a template.");
      return;
    }
    const existing = settings.taskTemplates || [];
    if (existing.some((e) => e.name === task.name.trim())) {
      showToast(`Template "${task.name.trim()}" already exists.`);
      return;
    }
    const t: TaskTemplate = {
      name: task.name.trim(),
      description: task.description,
    };
    updateSettings({ taskTemplates: [...existing, t] }, true);
    showToast(`Saved template "${t.name}".`);
  };

  const loadTemplate = (name: string) => {
    const tpl = (settings.taskTemplates || []).find((t) => t.name === name);
    if (tpl) {
      onUpdate({
        ...task,
        name: tpl.name,
        description: task.description
          ? `${task.description}<br/>${tpl.description}`
          : tpl.description,
      });
      showToast(`Loaded template "${tpl.name}".`);
    }
  };

  const templates = settings.taskTemplates || [];

  return (
    <div className="space-y-4 w-full">
      {/* Row 1: Task Name + Optional Quick Load Template */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
        <div
          className={
            templates.length > 0 ? "sm:col-span-7 min-w-0" : "sm:col-span-12 min-w-0"
          }
        >
          <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300 mb-1.5 truncate">
            Task name
          </label>
          <OrvenInput
            size="lg"
            value={task.name}
            hasError={showErrors && !task.name.trim()}
            onChange={(e) => onUpdate({ ...task, name: e.target.value })}
            onClear={() => onUpdate({ ...task, name: "" })}
            clearTitle="Clear task name"
            placeholder="e.g. Homepage Redesign & QA"
            autoFocus
          />
        </div>

        {templates.length > 0 && (
          <div className="sm:col-span-5 min-w-0">
            <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300 mb-1.5 truncate">
              Quick load template
            </label>
            <OrvenSelect
              size="lg"
              value=""
              onChange={(val) => {
                if (val) loadTemplate(val);
              }}
              placeholder="Insert template..."
              options={templates.map((t) => ({
                value: t.name,
                label: t.name,
              }))}
            />
          </div>
        )}
      </div>

      {/* Row 2: Rich Text Description / Notes */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
            Description & notes
          </label>
          <ActionButton variant="glass" size="sm" onClick={saveAsTemplate}>
            <BookmarkPlus className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
            <span>Save as Template</span>
          </ActionButton>
        </div>
        <div className="orven-quill-wrap">
          <ReactQuill
            theme="snow"
            value={task.description}
            onChange={(content) => onUpdate({ ...task, description: content })}
            placeholder="Describe deliverables, revisions, or scope notes..."
            modules={{
              toolbar: [
                [{ header: [1, false] }],
                ["bold", "italic", "underline", "link"],
                [{ list: "ordered" }, { list: "bullet" }],
                ["clean"],
              ],
            }}
          />
        </div>
      </div>

      {/* Row 3: ClickUp Task Link */}
      <div>
        <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300 mb-1.5">
          ClickUp task link{" "}
          <span className="text-slate-400 dark:text-zinc-500 font-normal">
            (optional)
          </span>
        </label>
        <OrvenInput
          size="lg"
          type="url"
          leftIcon={<Link2 className="w-4 h-4" />}
          value={task.clickupLink}
          onChange={(e) => onUpdate({ ...task, clickupLink: e.target.value })}
          onClear={() => onUpdate({ ...task, clickupLink: "" })}
          clearTitle="Clear ClickUp link"
          placeholder="https://app.clickup.com/t/..."
        />
      </div>

      {/* Row 4: Cost Breakdown (Orven Recessed Subpanel with Inline Math) */}
      <OrvenSubpanel className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200/70 dark:border-white/[0.06]">
          <div className="flex items-center gap-2 min-w-0">
            <Calculator className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="text-[0.8125rem] font-semibold text-slate-900 dark:text-white">
              Cost Breakdown
            </span>
            <StatusPill tone="neutral">
              {task.costs.length} {task.costs.length === 1 ? "item" : "items"}
            </StatusPill>
          </div>
          <FormulaBadge
            expression={task.costs.length > 0 ? `${task.costs.length} line${task.costs.length === 1 ? "" : "s"}` : ""}
            result={`${currencySymbol}${taskTotal.toLocaleString("en-US", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}`}
          />
        </div>

        {task.costs.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-zinc-500">
            No cost items yet. Add line items to bill hours or fixed deliverables.
          </p>
        ) : (
          <div className="space-y-2">
            {/* Column Headers (Desktop) */}
            <div className="hidden sm:grid sm:grid-cols-12 gap-2 px-0.5 text-xs font-medium text-slate-500 dark:text-zinc-400">
              <span className="col-span-4">Line item</span>
              <span className="col-span-2">Rate (math)</span>
              <span className="col-span-2">Qty</span>
              <span className="col-span-2">Unit</span>
              <span className="col-span-2 text-right pr-8">Subtotal</span>
            </div>

            {task.costs.map((cost) => {
              const rateText =
                rateDrafts[cost.id] !== undefined
                  ? rateDrafts[cost.id]
                  : cost.unitCost === 0
                  ? ""
                  : String(cost.unitCost);
              const qtyText =
                qtyDrafts[cost.id] !== undefined
                  ? qtyDrafts[cost.id]
                  : String(cost.quantity);
              const rateEval = evaluateInlineMath(rateText);
              const lineTotal = (cost.quantity || 0) * (cost.unitCost || 0);
              const currentUnit = cost.unit || "";
              const unitOptions = COST_UNIT_PRESETS.some(
                (u) => u.value === currentUnit
              )
                ? COST_UNIT_PRESETS
                : [
                    ...COST_UNIT_PRESETS,
                    { value: currentUnit, label: currentUnit },
                  ];

              return (
                <div key={cost.id} className="space-y-1">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <div className="sm:col-span-4 min-w-0">
                      <OrvenInput
                        size="md"
                        hasError={showErrors && !cost.label.trim()}
                        placeholder="e.g. Landing page design"
                        value={cost.label}
                        onChange={(e) =>
                          updateCostItem(cost.id, "label", e.target.value)
                        }
                        onClear={() => updateCostItem(cost.id, "label", "")}
                      />
                    </div>

                    <div className="sm:col-span-2 min-w-0">
                      <OrvenInput
                        size="md"
                        type="text"
                        inputMode="decimal"
                        hasError={showErrors && cost.unitCost === 0}
                        placeholder="0 or 50*2"
                        value={rateText}
                        onChange={(e) => {
                          const raw = e.target.value;
                          setRateDrafts((p) => ({ ...p, [cost.id]: raw }));
                          if (!raw.trim()) {
                            updateCostItem(cost.id, "unitCost", 0);
                            return;
                          }
                          const res = evaluateInlineMath(raw);
                          if (res.isValid) {
                            updateCostItem(cost.id, "unitCost", res.value);
                          }
                        }}
                        onBlur={() => {
                          const res = evaluateInlineMath(rateText);
                          if (res.isValid) {
                            updateCostItem(cost.id, "unitCost", res.value);
                            setRateDrafts((p) => {
                              const next = { ...p };
                              delete next[cost.id];
                              return next;
                            });
                          }
                        }}
                        leftIcon={
                          <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400">
                            {currencySymbol}
                          </span>
                        }
                        className="tabular-nums font-medium"
                      />
                    </div>

                    <div className="sm:col-span-2 min-w-0">
                      <OrvenInput
                        size="md"
                        type="text"
                        inputMode="decimal"
                        placeholder="1"
                        value={qtyText}
                        onChange={(e) => {
                          const raw = e.target.value;
                          setQtyDrafts((p) => ({ ...p, [cost.id]: raw }));
                          const res = evaluateInlineMath(raw);
                          if (res.isValid) {
                            updateCostItem(cost.id, "quantity", res.value);
                          } else if (!raw.trim()) {
                            updateCostItem(cost.id, "quantity", 0);
                          }
                        }}
                        onBlur={() => {
                          setQtyDrafts((p) => {
                            const next = { ...p };
                            delete next[cost.id];
                            return next;
                          });
                        }}
                        leftIcon={
                          <span className="text-xs text-slate-400 dark:text-zinc-500">
                            x
                          </span>
                        }
                        className="tabular-nums"
                      />
                    </div>

                    <div className="sm:col-span-2 min-w-0">
                      <OrvenSelect
                        size="md"
                        value={currentUnit}
                        onChange={(val) => updateCostItem(cost.id, "unit", val)}
                        options={unitOptions}
                        placeholder="Unit"
                      />
                    </div>

                    <div className="sm:col-span-2 flex items-center justify-between sm:justify-end gap-2">
                      <span className="text-xs font-semibold tabular-nums text-slate-900 dark:text-white truncate">
                        {currencySymbol}
                        {lineTotal.toFixed(2)}
                      </span>
                      <IconActionButton
                        size="sm"
                        variant="danger"
                        onClick={() => removeCostItem(cost.id)}
                        title="Remove cost item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </IconActionButton>
                    </div>
                  </div>

                  {rateEval.isValid && rateEval.hasOperators && (
                    <div className="pl-1">
                      <FormulaBadge
                        expression={rateEval.normalizedExpr}
                        result={`${currencySymbol}${rateEval.value.toFixed(2)}`}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <ActionButton variant="glass" size="sm" onClick={addCostItem}>
          <Plus className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
          <span>Add Cost Item</span>
        </ActionButton>
      </OrvenSubpanel>

      {/* Row 5: Deliverable Assets (Orven Recessed Subpanel) */}
      <OrvenSubpanel className="space-y-3">
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200/70 dark:border-white/[0.06]">
          <div className="flex items-center gap-2">
            <Paperclip className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="text-[0.8125rem] font-semibold text-slate-900 dark:text-white">
              Deliverable Assets
            </span>
          </div>
          <StatusPill tone="neutral">
            {task.assets.length} {task.assets.length === 1 ? "link" : "links"}
          </StatusPill>
        </div>

        {task.assets.length > 0 && (
          <div className="space-y-2">
            {task.assets.map((asset) => (
              <div
                key={asset.id}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
              >
                <div className="sm:col-span-4 min-w-0">
                  <OrvenInput
                    size="md"
                    placeholder="Asset label (e.g. Figma)"
                    value={asset.name}
                    onChange={(e) =>
                      updateAsset(asset.id, "name", e.target.value)
                    }
                    onClear={() => updateAsset(asset.id, "name", "")}
                  />
                </div>
                <div className="sm:col-span-8 flex items-center gap-2 min-w-0">
                  <OrvenInput
                    size="md"
                    type="url"
                    leftIcon={<Link2 className="w-3.5 h-3.5" />}
                    placeholder="https://..."
                    value={asset.url}
                    onChange={(e) =>
                      updateAsset(asset.id, "url", e.target.value)
                    }
                    onClear={() => updateAsset(asset.id, "url", "")}
                    containerClassName="flex-1 min-w-0"
                  />
                  <IconActionButton
                    size="sm"
                    variant="danger"
                    onClick={() => removeAsset(asset.id)}
                    title="Remove asset"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </IconActionButton>
                </div>
              </div>
            ))}
          </div>
        )}

        <ActionButton variant="glass" size="sm" onClick={addAsset}>
          <Plus className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
          <span>Add Asset Link</span>
        </ActionButton>
      </OrvenSubpanel>
    </div>
  );
};
