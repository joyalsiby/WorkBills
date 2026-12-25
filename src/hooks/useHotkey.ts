import { useEffect } from "react";

type KeyCombo =
  | "ctrl+s"
  | "cmd+s"
  | "ctrl+n"
  | "cmd+n"
  | "ctrl+k"
  | "cmd+k"
  | "esc";

interface UseHotkeyOptions {
  enabled?: boolean;
  ignoreWhenModalOpen?: boolean;
  ignoreInEditable?: boolean;
}

export function isModalDialogOpen(): boolean {
  return (
    typeof document !== "undefined" &&
    Boolean(document.querySelector('[role="dialog"][aria-modal="true"]'))
  );
}

export function isEditableElement(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  if (
    el.tagName === "INPUT" ||
    el.tagName === "TEXTAREA" ||
    el.tagName === "SELECT" ||
    el.isContentEditable
  ) {
    return true;
  }
  return Boolean(el.closest?.('[contenteditable="true"], .ql-editor'));
}

export function useHotkey(
  combo: KeyCombo,
  callback: (e: KeyboardEvent) => void,
  options?: UseHotkeyOptions
) {
  const enabled = options?.enabled !== false;
  const ignoreWhenModalOpen = options?.ignoreWhenModalOpen ?? false;
  const ignoreInEditable = options?.ignoreInEditable ?? false;

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (ignoreWhenModalOpen && isModalDialogOpen()) return;
      if (ignoreInEditable && isEditableElement(e.target)) return;

      const isCmdOrCtrl = (e.metaKey || e.ctrlKey) && !e.altKey;
      const key = e.key.toLowerCase();

      switch (combo) {
        case "ctrl+s":
        case "cmd+s":
          if (isCmdOrCtrl && !e.shiftKey && key === "s") {
            e.preventDefault();
            callback(e);
          }
          break;
        case "ctrl+n":
        case "cmd+n":
          if (isCmdOrCtrl && !e.shiftKey && key === "n") {
            e.preventDefault();
            callback(e);
          }
          break;
        case "ctrl+k":
        case "cmd+k":
          if (isCmdOrCtrl && !e.shiftKey && key === "k") {
            e.preventDefault();
            callback(e);
          }
          break;
        case "esc":
          if (key === "escape") {
            e.preventDefault();
            callback(e);
          }
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [combo, callback, enabled, ignoreWhenModalOpen, ignoreInEditable]);
}
