import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { Task, CostItem, Asset, TaskTemplate } from '../types';
import { useAppContext } from '../store/AppContext';
import { toast } from 'sonner';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { motion, AnimatePresence } from 'framer-motion';

interface TaskFormProps {
  task: Task;
  onUpdate: (updatedTask: Task) => void;
  currencySymbol: string;
}

export const TaskForm: React.FC<TaskFormProps> = ({ task, onUpdate, currencySymbol }) => {
  const { settings, updateSettings } = useAppContext();

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => onUpdate({ ...task, name: e.target.value });
  const handleLinkChange = (e: React.ChangeEvent<HTMLInputElement>) => onUpdate({ ...task, clickupLink: e.target.value });
  const handleDescriptionChange = (content: string) => onUpdate({ ...task, description: content });

  const addCostItem = () => onUpdate({ ...task, costs: [...task.costs, { id: Date.now().toString(), label: '', quantity: 1, unitCost: 0 }] });
  const updateCostItem = (id: string, field: keyof CostItem, value: string | number) =>
    onUpdate({ ...task, costs: task.costs.map(c => c.id === id ? { ...c, [field]: value } : c) });
  const removeCostItem = (id: string) => onUpdate({ ...task, costs: task.costs.filter(c => c.id !== id) });

  const addAsset = () => onUpdate({ ...task, assets: [...task.assets, { id: Date.now().toString(), name: '', url: '' }] });
  const updateAsset = (id: string, field: keyof Asset, value: string) =>
    onUpdate({ ...task, assets: task.assets.map(a => a.id === id ? { ...a, [field]: value } : a) });
  const removeAsset = (id: string) => onUpdate({ ...task, assets: task.assets.filter(a => a.id !== id) });

  const taskTotal = task.costs.reduce((acc, c) => acc + c.quantity * c.unitCost, 0);

  const saveAsTemplate = () => {
    if (!task.name) { toast.error('Task name required.'); return; }
    const t: TaskTemplate = { name: task.name, description: task.description };
    const existing = settings.taskTemplates || [];
    if (existing.some(e => e.name === t.name)) { toast.error(`Template "${t.name}" already exists.`); return; }
    updateSettings({ taskTemplates: [...existing, t] });
    toast.success('Saved as template');
  };

  const loadTemplate = (name: string) => {
    const tpl = (settings.taskTemplates || []).find(t => t.name === name);
    if (tpl) {
      onUpdate({ ...task, name: tpl.name, description: task.description ? `${task.description}<br/>${tpl.description}` : tpl.description });
      toast.success(`Loaded: ${tpl.name}`);
    }
  };

  // Shared row delete button
  const RemoveBtn = ({ onClick }: { onClick: () => void }) => (
    <button type="button" onClick={onClick}
      className="flex items-center justify-center w-8 h-8 rounded-control text-danger/60 hover:text-danger hover:bg-danger/15 transition-colors shrink-0">
      <Trash2 className="w-3.5 h-3.5" />
    </button>
  );

  return (
    <div className="flex flex-col gap-5 w-full">
      <Input label="Task Name" value={task.name} onChange={handleNameChange} placeholder="e.g. Homepage Redesign" autoFocus />

      {(settings.taskTemplates && settings.taskTemplates.length > 0) && (
        <div className="flex flex-col gap-1.5">
          <label className="text-[10px] font-semibold text-textMuted uppercase tracking-wider">Quick Load Template</label>
          <select
            className="w-full h-9 rounded-control border border-borderStrong bg-surfaceHigh px-3 text-sm text-textMain focus:outline-none focus:border-white/40 focus:bg-overlay transition-colors cursor-pointer"
            onChange={(e) => { if (e.target.value) loadTemplate(e.target.value); e.target.value = ''; }}
            defaultValue=""
          >
            <option value="" disabled>Select a template…</option>
            {settings.taskTemplates.map((t, i) => <option key={i} value={t.name}>{t.name}</option>)}
          </select>
        </div>
      )}

      {/* Description */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <label className="text-[10px] font-semibold text-textMuted uppercase tracking-wider">Description / Notes</label>
          <Button size="sm" variant="ghost" onClick={saveAsTemplate}>Save as Template</Button>
        </div>
        <div className="rounded-card overflow-hidden border border-borderStrong focus-within:border-white/40 transition-colors">
          <ReactQuill
            theme="snow"
            value={task.description}
            onChange={handleDescriptionChange}
            modules={{
              toolbar: [
                [{ header: [1, false] }],
                ['bold', 'italic', 'underline', 'link'],
                [{ list: 'ordered' }, { list: 'bullet' }],
                ['clean'],
              ],
            }}
          />
        </div>
      </div>

      <Input type="url" label="ClickUp Task Link (Optional)" value={task.clickupLink} onChange={handleLinkChange} placeholder="https://app.clickup.com/t/…" />

      {/* Assets */}
      <div className="flex flex-col gap-3 p-4 bg-surfaceHigh border border-border rounded-card">
        <h4 className="text-[10px] font-bold text-textFaint uppercase tracking-widest pb-2.5 border-b border-border">Assets</h4>

        <AnimatePresence>
          {task.assets.map(asset => (
            <motion.div
              key={asset.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, height: 0, overflow: 'hidden' }}
              className="flex flex-col sm:flex-row gap-2 items-start sm:items-center"
            >
              <div className="w-full sm:w-1/3">
                <Input placeholder="Asset Name" value={asset.name}
                  onChange={(e) => updateAsset(asset.id, 'name', e.target.value)} />
              </div>
              <div className="flex gap-2 items-center flex-1 w-full">
                <Input type="url" placeholder="URL (https://…)" value={asset.url}
                  onChange={(e) => updateAsset(asset.id, 'url', e.target.value)} />
                <RemoveBtn onClick={() => removeAsset(asset.id)} />
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        <Button variant="ghost" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={addAsset} className="self-start">
          Add Asset Link
        </Button>
      </div>

      {/* Cost Items */}
      <div className="flex flex-col gap-3 p-4 bg-surfaceHigh border border-border rounded-card">
        <div className="flex items-center justify-between pb-2.5 border-b border-border">
          <h4 className="text-[10px] font-bold text-textFaint uppercase tracking-widest">Cost Items</h4>
          <span className="text-xs font-bold text-textMain bg-overlay px-2.5 py-1 rounded-control border border-border">
            Total: {currencySymbol}{taskTotal.toFixed(2)}
          </span>
        </div>

        <AnimatePresence>
          {task.costs.map(cost => (
            <motion.div
              key={cost.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, height: 0, overflow: 'hidden' }}
              className="flex flex-col sm:flex-row gap-2 items-start sm:items-center"
            >
              <div className="flex-1 w-full">
                <Input placeholder="Label (e.g. Design file)" value={cost.label}
                  onChange={(e) => updateCostItem(cost.id, 'label', e.target.value)} />
              </div>
              <div className="flex gap-2 items-center w-full sm:w-auto">
                <div className="w-28">
                  <Input type="number" placeholder="Cost" value={cost.unitCost.toString()}
                    onChange={(e) => updateCostItem(cost.id, 'unitCost', parseFloat(e.target.value) || 0)}
                    prefixNode={<span className="text-textMuted text-xs">{currencySymbol}</span>} />
                </div>
                <span className="text-textFaint text-sm shrink-0">×</span>
                <div className="w-16">
                  <Input type="number" placeholder="Qty" value={cost.quantity.toString()}
                    onChange={(e) => updateCostItem(cost.id, 'quantity', parseFloat(e.target.value) || 0)} />
                </div>
                <RemoveBtn onClick={() => removeCostItem(cost.id)} />
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        <Button variant="ghost" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={addCostItem} className="self-start">
          Add Cost Item
        </Button>
      </div>
    </div>
  );
};
