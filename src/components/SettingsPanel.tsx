import React from 'react';
import { FolderOpen, FileText, CircleDollarSign, ImageIcon, X } from 'lucide-react';
import { useAppContext } from '../store/AppContext';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Switch } from './ui/Switch';

export const SettingsPanel: React.FC = () => {
  const { settings, updateSettings } = useAppContext();

  const getDisplayPath = (pathStr: string) => {
    if (!pathStr) return 'Default App Data';
    const parts = pathStr.split(/[/\\]/).filter(Boolean);
    if (parts.length <= 2) return pathStr;
    return `...\\${parts.slice(-2).join('\\')}`;
  };

  const getFileName = (pathStr: string) => {
    if (!pathStr) return '';
    const parts = pathStr.split(/[/\\]/).filter(Boolean);
    return parts[parts.length - 1] || '';
  };

  return (
    <div className="flex flex-col gap-7 w-full pb-10">
      {/* Header */}
      <div className="border-b border-border pb-6">
        <h1 className="text-2xl font-bold tracking-tight text-textMain">Settings</h1>
        <p className="text-sm text-textMuted mt-0.5">Configure your billing preferences and defaults</p>
      </div>

      {/* Section: Billing Defaults */}
      <div className="flex flex-col gap-2.5">
        <p className="text-[10px] font-bold text-textFaint uppercase tracking-widest px-0.5">Billing Defaults</p>
        <div className="rounded-xl border border-border overflow-hidden">
          {/* Row: Currency */}
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-border hover:bg-surface/60 transition-colors gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-surfaceHigh text-textMuted shrink-0">
                <CircleDollarSign className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-textMain">Currency Symbol</p>
                <p className="text-xs text-textMuted">Used in all calculations and exports</p>
              </div>
            </div>
            <div className="w-14 shrink-0">
              <Input
                value={settings.currencySymbol}
                onChange={(e) => updateSettings({ currencySymbol: e.target.value })}
                maxLength={1}
                className="text-center font-bold px-0"
              />
            </div>
          </div>

        </div>
      </div>

      {/* Section: Export Preferences */}
      <div className="flex flex-col gap-2.5">
        <p className="text-[10px] font-bold text-textFaint uppercase tracking-widest px-0.5">Export Preferences</p>
        <div className="rounded-card border border-border overflow-hidden">
          {/* Row: Logo */}
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-border hover:bg-overlay/40 transition-colors gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-surfaceHigh text-textMuted shrink-0">
                {settings.logoPath ? (
                  <img
                    src={`file://${settings.logoPath.replace(/\\/g, '/')}`}
                    alt="Logo"
                    className="w-8 h-8 rounded-lg object-contain"
                  />
                ) : (
                  <ImageIcon className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-textMain">Logo</p>
                <p className="text-xs text-textMuted truncate max-w-[180px]">
                  {settings.logoPath ? getFileName(settings.logoPath) : 'Shown on exported PDFs'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {settings.logoPath && (
                <button
                  onClick={() => updateSettings({ logoPath: '' })}
                  className="flex items-center justify-center w-7 h-7 rounded-md text-textMuted hover:text-red-400 hover:bg-red-500/10 transition-colors"
                  title="Remove logo"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <Button
                size="sm"
                variant="secondary"
                onClick={async () => {
                  const logoPath = await window.ipcRenderer.invoke('select-logo');
                  if (logoPath) updateSettings({ logoPath });
                }}
              >
                Browse
              </Button>
            </div>
          </div>

          {/* Row: Cost Breakdown */}
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-border hover:bg-overlay/40 transition-colors gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-surfaceHigh text-textMuted shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-textMain">Detailed Cost Breakdown</p>
                <p className="text-xs text-textMuted">Include cost items in generated PDFs</p>
              </div>
            </div>
            <Switch
              checked={settings.exportOptions.showCostBreakdown}
              onCheckedChange={(c) => updateSettings({ exportOptions: { ...settings.exportOptions, showCostBreakdown: c } })}
            />
          </div>

          {/* Row: Task Links */}
          <div className="flex items-center justify-between px-4 py-3.5 hover:bg-overlay/40 transition-colors gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-surfaceHigh text-textMuted shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-textMain">Show ClickUp Links</p>
                <p className="text-xs text-textMuted">Include direct task links in exports</p>
              </div>
            </div>
            <Switch
              checked={settings.exportOptions.showTaskLinks}
              onCheckedChange={(c) => updateSettings({ exportOptions: { ...settings.exportOptions, showTaskLinks: c } })}
            />
          </div>
        </div>
      </div>

      {/* Section: Storage */}
      <div className="flex flex-col gap-2.5">
        <p className="text-[10px] font-bold text-textFaint uppercase tracking-widest px-0.5">Storage</p>
        <div className="rounded-card border border-border overflow-hidden">
          <div className="flex flex-wrap items-center justify-between px-4 py-3.5 gap-3 hover:bg-overlay/40 transition-colors">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-surfaceHigh text-textMuted shrink-0">
                <FolderOpen className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-textMain">Save Location</p>
                <p className="text-xs text-textMuted">Where JSON data is stored</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <code className="text-xs font-mono text-textMuted max-w-[120px] sm:max-w-[182px] truncate bg-surfaceHigh px-2.5 py-1.5 rounded-md border border-border" title={settings.storagePath || 'Default App Data'}>
                {getDisplayPath(settings.storagePath)}
              </code>
              <Button
                size="sm"
                variant="secondary"
                onClick={async () => {
                  const path = await window.ipcRenderer.invoke('select-folder');
                  if (path) updateSettings({ storagePath: path });
                }}
              >
                Browse
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
