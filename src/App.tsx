import { useAppContext } from './store/AppContext';
import { MainLayout } from './components/MainLayout';
import { BillEditor } from './components/BillEditor';
import { SettingsPanel } from './components/SettingsPanel';
import { Dashboard } from './components/Dashboard';
import { HistoryView } from './components/HistoryView';
import { CommandPalette } from './components/CommandPalette';
import { ConfirmDialog } from './components/ui/ConfirmDialog';
import { Toaster } from 'sonner';
import { useHotkey } from './hooks/useHotkey';
import { useState, useEffect, useRef } from 'react';
import './App.css';

function App() {
  const { 
    currentBill, 
    activeView, 
    pendingNavigation, 
    confirmNavigation, 
    cancelNavigation,
    requestNavigation 
  } = useAppContext();
  const [cmdOpen, setCmdOpen] = useState(false);

  useHotkey('ctrl+k', () => setCmdOpen(o => !o));

  // Use a ref for the latest requestNavigation to avoid effect churn
  const requestNavRef = useRef(requestNavigation);
  useEffect(() => {
    requestNavRef.current = requestNavigation;
  }, [requestNavigation]);

  useEffect(() => {
    const handleCloseRequest = () => {
      console.log('[Renderer] Received window-close-request');
      requestNavRef.current('app-close');
    };
    
    if (window.ipcRenderer) {
      console.log('[Renderer] Registering window-close-request listener');
      window.ipcRenderer.on('window-close-request', handleCloseRequest);
      return () => {
        console.log('[Renderer] Unregistering window-close-request listener');
        window.ipcRenderer.off('window-close-request', handleCloseRequest);
      };
    }
  }, []); // Only register once

  const renderContent = () => {
    if (activeView === 'settings') return <SettingsPanel />;
    if (activeView === 'editor' && currentBill) return <BillEditor />;
    if (activeView === 'history') return <HistoryView />;
    return <Dashboard />;
  };

  return (
    <>
      <MainLayout>{renderContent()}</MainLayout>
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
      <ConfirmDialog 
        isOpen={!!pendingNavigation}
        title="Unsaved Changes"
        description="You have unsaved changes in your bill. If you leave now, your changes will be lost. Are you sure you want to discard them?"
        confirmText="Discard Changes"
        cancelText="Cancel"
        destructive={true}
        onConfirm={confirmNavigation}
        onCancel={cancelNavigation}
      />
      <Toaster theme="dark" position="top-right" closeButton richColors />
    </>
  );
}

export default App;
