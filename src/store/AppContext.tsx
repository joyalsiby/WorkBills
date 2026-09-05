/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { toast } from 'sonner';
import { Bill, Settings } from '../types';

interface AppContextType {
  currentBill: Bill | null;
  settings: Settings;
  history: Bill[];
  activeView: 'dashboard' | 'editor' | 'settings' | 'history';
  hasUnsavedChanges: boolean;
  pendingNavigation: NavigationTarget | null;
  requestNavigation: (target: NavigationTarget) => void;
  confirmNavigation: () => void;
  cancelNavigation: () => void;
  setActiveView: (view: 'dashboard' | 'editor' | 'settings' | 'history') => void;
  setCurrentBill: (bill: Bill | null) => void;
  updateSettings: (settings: Partial<Settings>) => void;
  saveCurrentBill: () => void;
  createNewBill: () => void;
  deleteBill: (id: string) => void;
}

export type NavigationTarget = 'dashboard' | 'settings' | 'history' | 'new-bill' | { type: 'bill'; bill: Bill } | 'app-close';

const defaultSettings: Settings = {
  currencySymbol: '$',
  storagePath: '',
  logoPath: '',
  exportOptions: {
    showTaskLinks: true,
    showCostBreakdown: true,
    themeStyle: 'modern',
  },
  taskTemplates: [],
};

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentBill, _setCurrentBill] = useState<Bill | null>(null);
  const [activeView, setActiveView] = useState<'dashboard' | 'editor' | 'settings' | 'history'>('dashboard');
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [history, setHistory] = useState<Bill[]>([]);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<NavigationTarget | null>(null);

  // Snapshot of the bill as it was last saved/loaded — used for dirty-check
  const savedSnapshot = useRef<string>('');

  const setCurrentBill = useCallback((bill: Bill | null) => {
    _setCurrentBill(bill);
    // When loading a bill (not editing), mark it as clean
    savedSnapshot.current = bill ? JSON.stringify(bill) : '';
    setHasUnsavedChanges(false);
  }, []);

  // Override: when the bill is mutated by BillEditor, track dirtiness
  const setCurrentBillDirty = useCallback((bill: Bill | null) => {
    _setCurrentBill(bill);
    const snap = bill ? JSON.stringify(bill) : '';
    setHasUnsavedChanges(snap !== savedSnapshot.current);
  }, []);

  const createNewBill = useCallback(() => {
    const today = new Date();
    const dayOfWeek = today.getDay();
    const daysUntilSunday = dayOfWeek === 0 ? 0 : 7 - dayOfWeek;
    const nextSunday = new Date(today);
    nextSunday.setDate(today.getDate() + daysUntilSunday);

    const dateFormatter = new Intl.DateTimeFormat('en-US', {
      month: 'long', day: 'numeric', year: 'numeric',
    });

    const yyyy = nextSunday.getFullYear();
    const mm = String(nextSunday.getMonth() + 1).padStart(2, '0');
    const dd = String(nextSunday.getDate()).padStart(2, '0');
    const localDateEquivalent = `${yyyy}-${mm}-${dd}T12:00:00.000Z`;

    const titleString = `Work Bill - ${dateFormatter.format(nextSunday)}`;

    // Generate Invoice Number: INV-YYYY-XXXX
    const currentYear = nextSunday.getFullYear();
    const billsThisYear = history.filter(b => {
      const bDate = new Date(b.date);
      return bDate.getFullYear() === currentYear;
    });
    
    // Find the highest sequence number for this year
    let maxSeq = 0;
    billsThisYear.forEach(b => {
      if (b.invoiceNumber) {
        const parts = b.invoiceNumber.split('-');
        if (parts.length === 3) {
          const seq = parseInt(parts[2]);
          if (!isNaN(seq) && seq > maxSeq) maxSeq = seq;
        }
      }
    });
    const nextSeq = String(maxSeq + 1).padStart(4, '0');
    const invoiceNumber = `INV-${currentYear}-${nextSeq}`;

    let copyIndex = 1;
    let finalTitle = titleString;
    while (history.some(b => b.title === finalTitle)) {
      finalTitle = `${titleString} (${copyIndex})`;
      copyIndex++;
    }

    const newBill: Bill = { 
      id: crypto.randomUUID(), 
      invoiceNumber,
      date: localDateEquivalent, 
      title: finalTitle, 
      tasks: [] 
    };
    
    // Check if we are being called directly instead of via requestNavigation
    if (hasUnsavedChanges && activeView === 'editor') {
      setPendingNavigation('new-bill');
      return;
    }
    
    _setCurrentBill(newBill);
    savedSnapshot.current = JSON.stringify(newBill);
    setHasUnsavedChanges(false);
    setActiveView('editor');
  }, [history, hasUnsavedChanges, activeView]);

  const executeNavigation = useCallback((target: NavigationTarget) => {
    setPendingNavigation(null);
    setHasUnsavedChanges(false);

    if (target === 'app-close') {
      window.ipcRenderer.send('force-close-window');
      return;
    }
    
    if (target === 'new-bill') {
      createNewBill();
      return;
    }
    
    if (typeof target === 'object' && target.type === 'bill') {
      setCurrentBill(target.bill);
      setActiveView('editor');
      return;
    }
    
    setActiveView(target as 'dashboard' | 'settings' | 'history');
  }, [setCurrentBill, createNewBill]);

  const requestNavigation = useCallback((target: NavigationTarget) => {
    console.log('[AppContext] requestNavigation:', { target, hasUnsavedChanges, activeView });
    // If we have unsaved changes, we should intercept. 
    // Usually only in editor, but for 'app-close' we should always intercept if dirty.
    if (hasUnsavedChanges && (activeView === 'editor' || target === 'app-close')) {
      console.log('[AppContext] Intercepting navigation due to unsaved changes');
      setPendingNavigation(target);
    } else {
      executeNavigation(target);
    }
  }, [hasUnsavedChanges, activeView, executeNavigation]);

  const confirmNavigation = useCallback(() => {
    if (pendingNavigation) {
      if (savedSnapshot.current) {
         try {
           _setCurrentBill(JSON.parse(savedSnapshot.current));
         } catch (e) {
           _setCurrentBill(null);
         }
      } else {
         _setCurrentBill(null);
      }
      executeNavigation(pendingNavigation);
    }
  }, [pendingNavigation, executeNavigation]);

  const cancelNavigation = useCallback(() => {
    setPendingNavigation(null);
  }, []);

  // Load settings and history from IPC on mount
  useEffect(() => {
    const loadAppData = async () => {
      const savedSettings = await window.ipcRenderer.invoke('get-settings');
      let loadedSettings = defaultSettings;
      if (savedSettings) {
        loadedSettings = { 
          ...defaultSettings, 
          ...savedSettings,
          exportOptions: {
            ...defaultSettings.exportOptions,
            ...(savedSettings.exportOptions || {})
          }
        };
        setSettings(loadedSettings);
      }

      if (loadedSettings.storagePath) {
        const savedHistory = await window.ipcRenderer.invoke('get-history', loadedSettings.storagePath);
        if (savedHistory && savedHistory.length > 0) {
          setHistory(savedHistory);
        }
      }
    };
    loadAppData();
  }, []);

  const updateSettings = async (newSettings: Partial<Settings>) => {
    const updated = { ...settings, ...newSettings };
    setSettings(updated);
    await window.ipcRenderer.invoke('save-settings', updated);
    toast.success('Settings updated');
  };

  const saveCurrentBill = useCallback(async () => {
    if (!currentBill) return;

    await window.ipcRenderer.invoke('save-bill', settings.storagePath, currentBill);

    // Update history
    setHistory((prev) => {
      const existing = prev.findIndex((b) => b.id === currentBill.id);
      if (existing >= 0) {
        const newHistory = [...prev];
        newHistory[existing] = currentBill;
        return newHistory;
      }
      return [currentBill, ...prev];
    });

    // Mark as clean after save
    savedSnapshot.current = JSON.stringify(currentBill);
    setHasUnsavedChanges(false);

    toast.success(`Saved "${currentBill.title}"`);
  }, [currentBill, settings.storagePath]);

  const deleteBill = async (id: string) => {
    const success = await window.ipcRenderer.invoke('delete-bill', settings.storagePath, id);
    if (success) {
      setHistory((prev) => prev.filter((b) => b.id !== id));
      if (currentBill?.id === id) {
        setCurrentBill(null);
        setActiveView('dashboard');
      }
      toast.success('Bill deleted');
    } else {
      toast.error('Failed to delete bill');
    }
  };



  return (
    <AppContext.Provider
      value={{
        currentBill,
        settings,
        history,
        activeView,
        hasUnsavedChanges,
        pendingNavigation,
        requestNavigation,
        confirmNavigation,
        cancelNavigation,
        setActiveView,
        setCurrentBill,
        updateSettings,
        saveCurrentBill,
        createNewBill,
        deleteBill,
      }}
    >
      {/* Pass the dirty-setter down via a separate context key so BillEditor can use it */}
      <SetDirtyContext.Provider value={setCurrentBillDirty}>
        {children}
      </SetDirtyContext.Provider>
    </AppContext.Provider>
  );
};

// Separate context for the "dirty-aware" setter so BillEditor can distinguish
// between "loading a bill" (clean) and "editing a bill" (dirty).
export const SetDirtyContext = createContext<((bill: Bill | null) => void) | undefined>(undefined);

export const useSetCurrentBillDirty = () => {
  const ctx = useContext(SetDirtyContext);
  if (!ctx) throw new Error('useSetCurrentBillDirty must be used within AppProvider');
  return ctx;
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};
