import { useEffect } from 'react';

type KeyCombo = 'ctrl+s' | 'cmd+s' | 'ctrl+n' | 'cmd+n' | 'ctrl+k' | 'cmd+k' | 'esc';

export function useHotkey(combo: KeyCombo, callback: (e: KeyboardEvent) => void) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isCmdOrCtrl = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();

      switch (combo) {
        case 'ctrl+s':
        case 'cmd+s':
          if (isCmdOrCtrl && key === 's') { e.preventDefault(); callback(e); }
          break;
        case 'ctrl+n':
        case 'cmd+n':
          if (isCmdOrCtrl && key === 'n') { e.preventDefault(); callback(e); }
          break;
        case 'ctrl+k':
        case 'cmd+k':
          if (isCmdOrCtrl && key === 'k') { e.preventDefault(); callback(e); }
          break;
        case 'esc':
          if (key === 'escape') {
            e.preventDefault();
            callback(e);
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [combo, callback]);
}
