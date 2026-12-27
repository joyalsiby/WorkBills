import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ORVEN_COLLAPSE,
  ORVEN_EASE,
  ORVEN_MEDIUM,
} from "../utils/motion";
import {
  Bold,
  BookmarkPlus,
  Calculator,
  Clipboard,
  Code,
  Copy,
  ExternalLink,
  HelpCircle,
  Italic,
  Link2,
  Paperclip,
  Plus,
  Scissors,
  Strikethrough,
  Table2,
  TextSelect,
  Trash2,
  Underline,
  Unlink,
  X,
} from "lucide-react";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import {
  Asset,
  CostItem,
  Task,
  TaskTemplate,
  computeTaskTotal,
  computeTemplateTotal,
} from "../types";
import { useAppContext } from "../store/AppContext";
import { backendService } from "../services/backend";
import { evaluateInlineMath } from "../utils/mathEval";
import { COST_UNIT_PRESETS, formatCurrencyAmount } from "../utils/invoiceMeta";
import {
  containsHtmlOrMarkdownTable,
  containsMarkdownTableSyntax,
  looksLikeMarkdown,
  markdownToRichHtml,
  normalizeEditableLinkUrl,
  normalizeLinkUrl,
  renderRichDescriptionHtml,
  richHtmlToMarkdown,
} from "../utils/richMarkdown";
import {
  ActionButton,
  FormulaBadge,
  IconActionButton,
  OrvenCollapse,
  OrvenContextMenuEntry,
  OrvenInput,
  OrvenSelect,
  OrvenSubpanel,
  SegmentedTabs,
  StatusPill,
  useContextMenu,
} from "./ui/OrvenUI";

interface TaskFormProps {
  task: Task;
  onUpdate: (updatedTask: Task) => void;
  currencySymbol: string;
  showErrors?: boolean;
  onNestedDialogChange?: (open: boolean) => void;
  /** "task" (default) inside a bill; "template" when creating/editing a reusable task template. */
  mode?: "task" | "template";
}

interface LinkEditState {
  index: number;
  length: number;
  text: string;
  url: string;
  isEditingExisting: boolean;
}

interface ToolbarTipState {
  label: string;
  shortcut?: string;
  x: number;
  y: number;
}

// Minimal typed subset of Quill 1.3.7 instance APIs used by TaskForm
interface QuillRange {
  index: number;
  length: number;
}

interface QuillEditorLike {
  root: HTMLElement;
  focus: () => void;
  getLength: () => number;
  getSelection: (focus?: boolean) => QuillRange | null;
  setSelection: (index: number, length?: number, source?: string) => void;
  getText: (index?: number, length?: number) => string;
  getFormat: (
    index?: number | QuillRange,
    length?: number
  ) => Record<string, unknown>;
  format: (name: string, value: unknown, source?: string) => void;
  formatLine: (
    index: number,
    length: number,
    name: string,
    value: unknown,
    source?: string
  ) => void;
  formatText: (
    index: number,
    length: number,
    name: string,
    value: unknown,
    source?: string
  ) => void;
  insertText: (
    index: number,
    text: string,
    formats?: Record<string, unknown> | string,
    value?: unknown,
    source?: string
  ) => void;
  deleteText: (index: number, length: number, source?: string) => void;
  getLine: (index: number) => [{ domNode?: HTMLElement }, number];
  clipboard: {
    dangerouslyPasteHTML: (
      index: number,
      html: string,
      source?: string
    ) => void;
  };
}

const TOOLBAR_TOOLTIPS: {
  selector: string;
  label: string;
  shortcut?: string;
}[] = [
  { selector: ".ql-header .ql-picker-label", label: "Heading level" },
  { selector: "button.ql-bold", label: "Bold", shortcut: "Ctrl+B" },
  { selector: "button.ql-italic", label: "Italic", shortcut: "Ctrl+I" },
  { selector: "button.ql-underline", label: "Underline", shortcut: "Ctrl+U" },
  { selector: "button.ql-strike", label: "Strikethrough" },
  { selector: "button.ql-code", label: "Inline code" },
  { selector: "button.ql-link", label: "Insert or edit link", shortcut: "Ctrl+K" },
  { selector: 'button.ql-list[value="ordered"]', label: "Numbered list" },
  { selector: 'button.ql-list[value="bullet"]', label: "Bullet list" },
  { selector: 'button.ql-list[value="check"]', label: "Checklist" },
  { selector: "button.ql-blockquote", label: "Blockquote" },
  { selector: "button.ql-code-block", label: "Code block" },
  { selector: "button.ql-insertTable", label: "Insert table" },
  { selector: "button.ql-clean", label: "Clear formatting" },
];

const TABLE_ICON_SVG =
  '<svg viewBox="0 0 18 18" fill="none"><rect class="ql-stroke" x="2.5" y="3" width="13" height="12" rx="1.5" stroke-width="1.35"/><line class="ql-stroke" x1="2.5" y1="7" x2="15.5" y2="7" stroke-width="1.35"/><line class="ql-stroke" x1="2.5" y1="11" x2="15.5" y2="11" stroke-width="1.35"/><line class="ql-stroke" x1="9" y1="3" x2="9" y2="15" stroke-width="1.35"/></svg>';

type TableColAlign = "left" | "center" | "right";

interface TableBuilderState {
  headers: string[];
  aligns: TableColAlign[];
  rows: string[][];
}

function createInitialTableBuilder(): TableBuilderState {
  return {
    headers: ["Column 1", "Column 2"],
    aligns: ["left", "left"],
    rows: [
      ["", ""],
      ["", ""],
    ],
  };
}

function escapeMdTableCell(val: string): string {
  return val.replace(/\r?\n/g, " ").replace(/\|/g, "\\|").trim();
}

function buildMarkdownFromTableBuilder(state: TableBuilderState): string {
  const headerLine = `| ${state.headers
    .map((h, i) => escapeMdTableCell(h) || `Column ${i + 1}`)
    .join(" | ")} |`;
  const delimLine = `| ${state.aligns
    .map((a) => (a === "center" ? ":---:" : a === "right" ? "---:" : ":---"))
    .join(" | ")} |`;
  const bodyLines = state.rows.map(
    (r) =>
      `| ${state.headers
        .map((_, colIdx) => escapeMdTableCell(r[colIdx] || ""))
        .join(" | ")} |`
  );
  return [headerLine, delimLine, ...bodyLines].join("\n");
}

const MARKDOWN_TIPS = [
  { syntax: "# / ## / ###", desc: "Headings" },
  { syntax: "**bold**", desc: "Bold" },
  { syntax: "*italic*", desc: "Italic" },
  { syntax: "~~strike~~", desc: "Strike" },
  { syntax: "`code`", desc: "Code" },
  { syntax: "- / 1.", desc: "Lists" },
  { syntax: "[ ] / [x]", desc: "Checklist" },
  { syntax: "> quote", desc: "Quote" },
  { syntax: "| A | B |", desc: "Table (Markdown mode)" },
  { syntax: "[text](url)", desc: "Link" },
  { syntax: "Select + Ctrl+V URL", desc: "Auto-hyperlink" },
  { syntax: "Right-click link", desc: "Edit / Open / Remove" },
];

function findLinkSpanAtIndex(
  quill: QuillEditorLike,
  cursorIndex: number
): { index: number; length: number; url: string; text: string } | null {
  const totalLen = Math.max(0, quill.getLength() - 1);
  if (totalLen === 0) return null;

  const probeIndices = [
    Math.min(cursorIndex, totalLen - 1),
    Math.max(0, cursorIndex - 1),
  ];

  let hitIdx = -1;
  let hitUrl = "";
  for (const idx of probeIndices) {
    if (idx < 0 || idx >= totalLen) continue;
    const fmt = quill.getFormat(idx, 1);
    if (typeof fmt.link === "string" && fmt.link.trim()) {
      hitIdx = idx;
      hitUrl = fmt.link;
      break;
    }
  }
  if (hitIdx < 0) return null;

  let start = hitIdx;
  while (start > 0) {
    const prevFmt = quill.getFormat(start - 1, 1);
    if (prevFmt.link === hitUrl) start -= 1;
    else break;
  }

  let end = hitIdx + 1;
  while (end < totalLen) {
    const nextFmt = quill.getFormat(end, 1);
    if (nextFmt.link === hitUrl) end += 1;
    else break;
  }

  const length = end - start;
  return {
    index: start,
    length,
    url: hitUrl,
    text: quill.getText(start, length),
  };
}

function findLinkSpanInRange(
  quill: QuillEditorLike,
  range: QuillRange
): { index: number; length: number; url: string; text: string } | null {
  const direct = findLinkSpanAtIndex(quill, range.index);
  if (direct) return direct;
  if (range.length <= 0) return null;

  const end = Math.min(quill.getLength() - 1, range.index + range.length);
  for (let i = range.index; i < end; i++) {
    const fmt = quill.getFormat(i, 1);
    if (typeof fmt.link === "string" && fmt.link.trim()) {
      return findLinkSpanAtIndex(quill, i);
    }
  }
  return null;
}

export const TaskForm: React.FC<TaskFormProps> = ({
  task,
  onUpdate,
  currencySymbol,
  showErrors = false,
  onNestedDialogChange,
  mode = "task",
}) => {
  const { settings, saveTaskTemplate, showToast } = useAppContext();
  const { openContextMenu } = useContextMenu();

  const [rateDrafts, setRateDrafts] = useState<Record<string, string>>({});
  const [qtyDrafts, setQtyDrafts] = useState<Record<string, string>>({});
  const initialHasTable = containsHtmlOrMarkdownTable(task.description);
  const [editorMode, setEditorMode] = useState<"rich" | "markdown" | "preview">(
    () => (initialHasTable ? "markdown" : "rich")
  );
  const [markdownDraft, setMarkdownDraft] = useState<string>(() =>
    initialHasTable ? richHtmlToMarkdown(task.description) : ""
  );
  const [showMarkdownTips, setShowMarkdownTips] = useState(false);

  const [linkDialog, setLinkDialog] = useState<LinkEditState | null>(null);
  const [linkUrlError, setLinkUrlError] = useState(false);
  const [tableBuilder, setTableBuilder] = useState<TableBuilderState | null>(
    null
  );
  const [toolbarTip, setToolbarTip] = useState<ToolbarTipState | null>(null);

  const quillRef = useRef<ReactQuill | null>(null);
  const quillWrapRef = useRef<HTMLDivElement | null>(null);
  const mdTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const linkUrlInputRef = useRef<HTMLInputElement | null>(null);
  const isTransformingMdRef = useRef(false);

  useEffect(() => {
    onNestedDialogChange?.(Boolean(linkDialog || tableBuilder));
    return () => {
      onNestedDialogChange?.(false);
    };
  }, [linkDialog, tableBuilder, onNestedDialogChange]);

  const getQuill = useCallback((): QuillEditorLike | null => {
    const editor = quillRef.current?.getEditor?.();
    return (editor as unknown as QuillEditorLike) || null;
  }, []);

  const openLinkEditorForSelection = useCallback(
    (explicitRange?: QuillRange | null) => {
      const quill = getQuill();
      if (!quill) return;

      const range =
        explicitRange ??
        quill.getSelection(true) ?? {
          index: Math.max(0, quill.getLength() - 1),
          length: 0,
        };

      const existingLink = findLinkSpanInRange(quill, range);
      setLinkUrlError(false);

      if (existingLink) {
        setLinkDialog({
          index: existingLink.index,
          length: existingLink.length,
          text: existingLink.text,
          url: existingLink.url,
          isEditingExisting: true,
        });
        return;
      }

      const selectedText =
        range.length > 0 ? quill.getText(range.index, range.length) : "";
      const maybeUrl = normalizeLinkUrl(selectedText);
      setLinkDialog({
        index: range.index,
        length: range.length,
        text: selectedText,
        url: maybeUrl || "",
        isEditingExisting: false,
      });
    },
    [getQuill]
  );

  // Focus URL input when the link dialog opens and trap Escape so parent Task dialog stays open
  useEffect(() => {
    if (!linkDialog) return;
    const t = window.setTimeout(() => {
      linkUrlInputRef.current?.focus();
      linkUrlInputRef.current?.select();
    }, 20);
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        setLinkDialog(null);
      }
    };
    document.addEventListener("keydown", onEsc, true);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("keydown", onEsc, true);
    };
  }, [linkDialog]);

  // Trap Escape inside Table Builder so parent Task dialog stays open
  useEffect(() => {
    if (!tableBuilder) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        setTableBuilder(null);
      }
    };
    document.addEventListener("keydown", onEsc, true);
    return () => document.removeEventListener("keydown", onEsc, true);
  }, [tableBuilder]);

  const openLinkEditorRef = useRef(openLinkEditorForSelection);
  useEffect(() => {
    openLinkEditorRef.current = openLinkEditorForSelection;
  }, [openLinkEditorForSelection]);

  const openTableBuilderRef = useRef(() => {
    setTableBuilder(createInitialTableBuilder());
  });

  const quillModules = useMemo(
    () => ({
      toolbar: {
        container: [
          [{ header: [1, 2, 3, false] }],
          ["bold", "italic", "underline", "strike", "code"],
          ["link"],
          [{ list: "ordered" }, { list: "bullet" }, { list: "check" }],
          ["blockquote", "code-block", "insertTable"],
          ["clean"],
        ],
        handlers: {
          link: () => {
            openLinkEditorRef.current();
          },
          insertTable: () => {
            openTableBuilderRef.current();
          },
        },
      },
    }),
    []
  );

  const taskRef = useRef(task);
  const onUpdateRef = useRef(onUpdate);
  useEffect(() => {
    taskRef.current = task;
    onUpdateRef.current = onUpdate;
  }, [task, onUpdate]);

  // Attach Paste-URL-to-Link, Paste-Markdown (incl. Tables), Ctrl+K, and Live Markdown typing shortcuts to Quill
  useEffect(() => {
    if (editorMode !== "rich") return;
    const quill = getQuill();
    if (!quill?.root) return;
    const root = quill.root;

    const handlePaste = (e: ClipboardEvent) => {
      const clipboard = e.clipboardData;
      if (!clipboard) return;
      const plain = clipboard.getData("text/plain") || "";
      const html = clipboard.getData("text/html") || "";
      const range = quill.getSelection(true);

      // 1. Pasting a URL onto selected text turns the selection into a hyperlink
      const pastedUrl = normalizeLinkUrl(plain);
      if (range && range.length > 0 && pastedUrl) {
        e.preventDefault();
        e.stopImmediatePropagation();
        quill.formatText(range.index, range.length, "link", pastedUrl, "user");
        quill.setSelection(range.index + range.length, 0, "silent");
        showToast("Hyperlinked selected text.");
        return;
      }

      // 2. Pasting a Markdown table switches cleanly to Markdown mode so Quill doesn't strip <table> tags
      if (containsMarkdownTableSyntax(plain)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        const existingMd = richHtmlToMarkdown(taskRef.current.description).trim();
        const combinedMd = existingMd
          ? `${existingMd}\n\n${plain.trim()}`
          : plain.trim();
        setMarkdownDraft(combinedMd);
        onUpdateRef.current({
          ...taskRef.current,
          description: markdownToRichHtml(combinedMd),
        });
        setEditorMode("markdown");
        showToast(
          "Markdown table detected — switched to Markdown mode to preserve table formatting."
        );
        return;
      }

      // 3. Pasting plain Markdown text converts cleanly to rich HTML
      if (!html && looksLikeMarkdown(plain)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        const insertAt = range ? range.index : Math.max(0, quill.getLength() - 1);
        if (range && range.length > 0) {
          quill.deleteText(range.index, range.length, "user");
        }
        const rendered = markdownToRichHtml(plain);
        if (rendered) {
          quill.clipboard.dangerouslyPasteHTML(insertAt, rendered, "user");
        }
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+K inside Description & Notes opens Add/Edit Link instead of Command Palette
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        e.stopPropagation();
        openLinkEditorRef.current();
      }
    };

    // Live Markdown typing shortcuts (block prefixes on Space, inline patterns on closing token)
    const handleTextChange = (
      _delta: unknown,
      _oldDelta: unknown,
      source: string
    ) => {
      if (source !== "user" || isTransformingMdRef.current) return;
      const sel = quill.getSelection();
      if (!sel || sel.length > 0) return;

      const [lineBlot, offset] = quill.getLine(sel.index);
      if (!lineBlot || offset <= 0) return;

      const lineStart = sel.index - offset;
      const beforeCursor = quill.getText(lineStart, offset);
      const lineFmt = quill.getFormat(lineStart, 1);

      // Skip markdown auto-transforms inside code blocks
      if (lineFmt["code-block"]) return;

      const runTransform = (fn: () => void) => {
        isTransformingMdRef.current = true;
        try {
          fn();
        } finally {
          isTransformingMdRef.current = false;
        }
      };

      // Block-level Markdown shortcuts triggered by trailing space
      const blockMatch = beforeCursor.match(
        /^(#{1,3}|[-*+]|1\.|\[[ xX]\]|>|```)\s$/
      );
      if (blockMatch) {
        const token = blockMatch[1];
        runTransform(() => {
          quill.deleteText(lineStart, beforeCursor.length, "user");
          if (token === "#") quill.formatLine(lineStart, 1, "header", 1, "user");
          else if (token === "##")
            quill.formatLine(lineStart, 1, "header", 2, "user");
          else if (token === "###")
            quill.formatLine(lineStart, 1, "header", 3, "user");
          else if (token === "-" || token === "*" || token === "+")
            quill.formatLine(lineStart, 1, "list", "bullet", "user");
          else if (token === "1.")
            quill.formatLine(lineStart, 1, "list", "ordered", "user");
          else if (token === "[ ]")
            quill.formatLine(lineStart, 1, "list", "unchecked", "user");
          else if (token === "[x]" || token === "[X]")
            quill.formatLine(lineStart, 1, "list", "checked", "user");
          else if (token === ">")
            quill.formatLine(lineStart, 1, "blockquote", true, "user");
          else if (token === "```")
            quill.formatLine(lineStart, 1, "code-block", true, "user");
          quill.setSelection(lineStart, 0, "silent");
        });
        return;
      }

      // Inline Markdown link: [label](https://example.com)
      const mdLinkMatch = beforeCursor.match(
        /\[([^\]]+)\]\(((?:https?:\/\/|mailto:|www\.)[^)\s]+)\)$/
      );
      if (mdLinkMatch) {
        const safeUrl = normalizeLinkUrl(mdLinkMatch[2]);
        if (safeUrl) {
          const full = mdLinkMatch[0];
          const label = mdLinkMatch[1];
          const startIdx = sel.index - full.length;
          runTransform(() => {
            quill.deleteText(startIdx, full.length, "user");
            quill.insertText(startIdx, label, { link: safeUrl }, undefined, "user");
            quill.setSelection(startIdx + label.length, 0, "silent");
            quill.format("link", false, "silent");
          });
          return;
        }
      }

      // Inline Bold: **text**
      const boldMatch = beforeCursor.match(/\*\*([^*\n]+)\*\*$/);
      if (boldMatch) {
        const full = boldMatch[0];
        const inner = boldMatch[1];
        const startIdx = sel.index - full.length;
        runTransform(() => {
          quill.deleteText(startIdx, full.length, "user");
          quill.insertText(startIdx, inner, { bold: true }, undefined, "user");
          quill.setSelection(startIdx + inner.length, 0, "silent");
          quill.format("bold", false, "silent");
        });
        return;
      }

      // Inline Strikethrough: ~~text~~
      const strikeMatch = beforeCursor.match(/~~([^~\n]+)~~$/);
      if (strikeMatch) {
        const full = strikeMatch[0];
        const inner = strikeMatch[1];
        const startIdx = sel.index - full.length;
        runTransform(() => {
          quill.deleteText(startIdx, full.length, "user");
          quill.insertText(startIdx, inner, { strike: true }, undefined, "user");
          quill.setSelection(startIdx + inner.length, 0, "silent");
          quill.format("strike", false, "silent");
        });
        return;
      }

      // Inline Code: `code`
      const codeMatch = beforeCursor.match(/`([^`\n]+)`$/);
      if (codeMatch) {
        const full = codeMatch[0];
        const inner = codeMatch[1];
        const startIdx = sel.index - full.length;
        runTransform(() => {
          quill.deleteText(startIdx, full.length, "user");
          quill.insertText(startIdx, inner, { code: true }, undefined, "user");
          quill.setSelection(startIdx + inner.length, 0, "silent");
          quill.format("code", false, "silent");
        });
        return;
      }

      // Inline Italic: *text* (guarded so ** doesn't trigger early)
      const italicMatch = beforeCursor.match(/(?:^|[^*])\*([^*\n]+)\*$/);
      if (italicMatch && !beforeCursor.endsWith("**")) {
        const inner = italicMatch[1];
        const tokenLen = inner.length + 2;
        const startIdx = sel.index - tokenLen;
        runTransform(() => {
          quill.deleteText(startIdx, tokenLen, "user");
          quill.insertText(startIdx, inner, { italic: true }, undefined, "user");
          quill.setSelection(startIdx + inner.length, 0, "silent");
          quill.format("italic", false, "silent");
        });
      }
    };

    const rawQuill = quillRef.current?.getEditor?.();
    root.addEventListener("paste", handlePaste, true);
    root.addEventListener("keydown", handleKeyDown, true);
    rawQuill?.on?.("text-change", handleTextChange);

    return () => {
      root.removeEventListener("paste", handlePaste, true);
      root.removeEventListener("keydown", handleKeyDown, true);
      rawQuill?.off?.("text-change", handleTextChange);
    };
  }, [editorMode, getQuill, showToast]);

  // Wire rich Orven tooltips (with shortcut pills) onto Quill's snow toolbar buttons
  useEffect(() => {
    if (editorMode !== "rich") return;
    const wrap = quillWrapRef.current;
    if (!wrap) return;
    const toolbar = wrap.querySelector(".ql-toolbar");
    if (!toolbar) return;

    const cleanups: (() => void)[] = [];
    const tableBtn = toolbar.querySelector(
      "button.ql-insertTable"
    ) as HTMLElement | null;
    if (tableBtn && !tableBtn.innerHTML.trim()) {
      tableBtn.innerHTML = TABLE_ICON_SVG;
    }
    for (const def of TOOLBAR_TOOLTIPS) {
      const el = toolbar.querySelector(def.selector) as HTMLElement | null;
      if (!el) continue;
      el.setAttribute(
        "aria-label",
        def.shortcut ? `${def.label} (${def.shortcut})` : def.label
      );
      const onEnter = () => {
        const r = el.getBoundingClientRect();
        setToolbarTip({
          label: def.label,
          shortcut: def.shortcut,
          x: r.left + r.width / 2,
          y: r.top,
        });
      };
      const onLeave = () => setToolbarTip(null);
      el.addEventListener("mouseenter", onEnter);
      el.addEventListener("mouseleave", onLeave);
      el.addEventListener("mousedown", onLeave);
      cleanups.push(() => {
        el.removeEventListener("mouseenter", onEnter);
        el.removeEventListener("mouseleave", onLeave);
        el.removeEventListener("mousedown", onLeave);
      });
    }
    return () => {
      setToolbarTip(null);
      cleanups.forEach((fn) => fn());
    };
  }, [editorMode]);

  const handleSaveLinkDialog = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!linkDialog) return;
    const quill = getQuill();
    if (!quill) return;

    const safeUrl = normalizeEditableLinkUrl(linkDialog.url);
    if (!safeUrl) {
      setLinkUrlError(true);
      return;
    }

    const finalText = linkDialog.text.trim() || safeUrl;
    if (linkDialog.length > 0) {
      quill.deleteText(linkDialog.index, linkDialog.length, "user");
    }
    quill.insertText(
      linkDialog.index,
      finalText,
      { link: safeUrl },
      undefined,
      "user"
    );
    quill.setSelection(linkDialog.index + finalText.length, 0, "silent");
    quill.format("link", false, "silent");
    setLinkDialog(null);
    quill.focus();
  };

  const handleRemoveLinkDialog = () => {
    if (!linkDialog) return;
    const quill = getQuill();
    if (!quill) return;
    if (linkDialog.length > 0) {
      quill.formatText(linkDialog.index, linkDialog.length, "link", false, "user");
    }
    setLinkDialog(null);
    quill.focus();
  };

  // Dedicated Right-Click Context Menu for Description & Notes (Link editing + Formatting + Clipboard)
  const handleQuillContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
    const quill = getQuill();
    if (!quill) return;
    const target = e.target as HTMLElement | null;
    if (!target || !quill.root.contains(target)) return;

    e.preventDefault();
    e.stopPropagation();

    // If user right-clicked directly on an <a> tag without selecting, locate its span via DOM/Quill
    let sel = quill.getSelection();
    const clickedAnchor = target.closest("a") as HTMLAnchorElement | null;
    if (clickedAnchor && quill.root.contains(clickedAnchor) && (!sel || sel.length === 0)) {
      const domSel = window.getSelection();
      if (domSel) {
        const range = document.createRange();
        range.selectNodeContents(clickedAnchor);
        domSel.removeAllRanges();
        domSel.addRange(range);
      }
      sel = quill.getSelection(true);
    }

    const activeRange: QuillRange = sel || {
      index: Math.max(0, quill.getLength() - 1),
      length: 0,
    };
    const selectedText =
      activeRange.length > 0
        ? quill.getText(activeRange.index, activeRange.length)
        : "";
    const linkInfo = findLinkSpanInRange(quill, activeRange);
    const fmt = quill.getFormat(activeRange);

    const entries: OrvenContextMenuEntry[] = [];

    if (linkInfo) {
      entries.push(
        {
          type: "header",
          label: "Link",
          sublabel: linkInfo.url.replace(/^https?:\/\//, "").slice(0, 26),
        },
        {
          id: "ql-link-edit",
          label: "Edit Link...",
          icon: <Link2 className="w-3.5 h-3.5" />,
          shortcut: "Ctrl+K",
          onSelect: () => {
            setLinkUrlError(false);
            setLinkDialog({
              index: linkInfo.index,
              length: linkInfo.length,
              text: linkInfo.text,
              url: linkInfo.url,
              isEditingExisting: true,
            });
          },
        },
        {
          id: "ql-link-open",
          label: "Open Link",
          icon: <ExternalLink className="w-3.5 h-3.5" />,
          onSelect: () => backendService.openExternalUrl(linkInfo.url),
        },
        {
          id: "ql-link-copy",
          label: "Copy Link Address",
          icon: <Copy className="w-3.5 h-3.5" />,
          onSelect: async () => {
            try {
              await navigator.clipboard.writeText(linkInfo.url);
              showToast("Copied link address.");
            } catch {
              // ignore
            }
          },
        },
        {
          id: "ql-link-remove",
          label: "Remove Link",
          icon: <Unlink className="w-3.5 h-3.5" />,
          danger: true,
          onSelect: () => {
            quill.formatText(linkInfo.index, linkInfo.length, "link", false, "user");
            quill.focus();
          },
        },
        { type: "divider" }
      );
    } else {
      entries.push(
        {
          id: "ql-link-add",
          label: selectedText ? "Add Link to Selection..." : "Insert Link...",
          icon: <Link2 className="w-3.5 h-3.5" />,
          shortcut: "Ctrl+K",
          onSelect: () => openLinkEditorForSelection(activeRange),
        },
        { type: "divider" }
      );
    }

    if (activeRange.length > 0) {
      entries.push(
        {
          id: "ql-format",
          label: "Format",
          icon: <Bold className="w-3.5 h-3.5" />,
          children: [
            {
              id: "ql-fmt-bold",
              label: "Bold",
              icon: <Bold className="w-3.5 h-3.5" />,
              shortcut: "Ctrl+B",
              checked: Boolean(fmt.bold),
              onSelect: () => {
                quill.formatText(activeRange.index, activeRange.length, "bold", !fmt.bold, "user");
                quill.focus();
              },
            },
            {
              id: "ql-fmt-italic",
              label: "Italic",
              icon: <Italic className="w-3.5 h-3.5" />,
              shortcut: "Ctrl+I",
              checked: Boolean(fmt.italic),
              onSelect: () => {
                quill.formatText(activeRange.index, activeRange.length, "italic", !fmt.italic, "user");
                quill.focus();
              },
            },
            {
              id: "ql-fmt-underline",
              label: "Underline",
              icon: <Underline className="w-3.5 h-3.5" />,
              shortcut: "Ctrl+U",
              checked: Boolean(fmt.underline),
              onSelect: () => {
                quill.formatText(activeRange.index, activeRange.length, "underline", !fmt.underline, "user");
                quill.focus();
              },
            },
            {
              id: "ql-fmt-strike",
              label: "Strikethrough",
              icon: <Strikethrough className="w-3.5 h-3.5" />,
              checked: Boolean(fmt.strike),
              onSelect: () => {
                quill.formatText(activeRange.index, activeRange.length, "strike", !fmt.strike, "user");
                quill.focus();
              },
            },
            {
              id: "ql-fmt-code",
              label: "Inline Code",
              icon: <Code className="w-3.5 h-3.5" />,
              checked: Boolean(fmt.code),
              onSelect: () => {
                quill.formatText(activeRange.index, activeRange.length, "code", !fmt.code, "user");
                quill.focus();
              },
            },
          ],
        },
        { type: "divider" }
      );
    }

    entries.push(
      {
        id: "ql-cut",
        label: "Cut",
        icon: <Scissors className="w-3.5 h-3.5" />,
        shortcut: "Ctrl+X",
        disabled: activeRange.length === 0,
        onSelect: async () => {
          try {
            await navigator.clipboard.writeText(selectedText);
          } catch {
            // ignore
          }
          quill.deleteText(activeRange.index, activeRange.length, "user");
          quill.focus();
        },
      },
      {
        id: "ql-copy",
        label: "Copy",
        icon: <Copy className="w-3.5 h-3.5" />,
        shortcut: "Ctrl+C",
        disabled: activeRange.length === 0,
        onSelect: async () => {
          try {
            await navigator.clipboard.writeText(selectedText);
            showToast("Copied to clipboard.");
          } catch {
            // ignore
          }
        },
      },
      {
        id: "ql-paste",
        label: "Paste",
        icon: <Clipboard className="w-3.5 h-3.5" />,
        shortcut: "Ctrl+V",
        onSelect: async () => {
          try {
            const clip = await navigator.clipboard.readText();
            const pastedUrl = normalizeLinkUrl(clip);
            if (activeRange.length > 0 && pastedUrl) {
              quill.formatText(activeRange.index, activeRange.length, "link", pastedUrl, "user");
              quill.setSelection(activeRange.index + activeRange.length, 0, "silent");
              showToast("Hyperlinked selected text.");
            } else if (looksLikeMarkdown(clip)) {
              if (activeRange.length > 0) {
                quill.deleteText(activeRange.index, activeRange.length, "user");
              }
              quill.clipboard.dangerouslyPasteHTML(
                activeRange.index,
                markdownToRichHtml(clip),
                "user"
              );
            } else {
              if (activeRange.length > 0) {
                quill.deleteText(activeRange.index, activeRange.length, "user");
              }
              quill.insertText(activeRange.index, clip, "user");
              quill.setSelection(activeRange.index + clip.length, 0, "silent");
            }
            quill.focus();
          } catch {
            showToast("Clipboard paste blocked. Press Ctrl+V.");
          }
        },
      },
      { type: "divider" },
      {
        id: "ql-select-all",
        label: "Select All",
        icon: <TextSelect className="w-3.5 h-3.5" />,
        shortcut: "Ctrl+A",
        disabled: quill.getLength() <= 1,
        onSelect: () => {
          quill.focus();
          quill.setSelection(0, Math.max(0, quill.getLength() - 1), "user");
        },
      }
    );

    openContextMenu(e, entries);
  };

  const hasTableInDescription = useMemo(
    () =>
      editorMode === "markdown"
        ? containsMarkdownTableSyntax(markdownDraft)
        : containsHtmlOrMarkdownTable(task.description),
    [editorMode, markdownDraft, task.description]
  );

  const handleModeSwitch = (nextMode: "rich" | "markdown" | "preview") => {
    if (nextMode === editorMode) return;

    if (nextMode === "rich") {
      const currentHtml =
        editorMode === "markdown"
          ? markdownToRichHtml(markdownDraft)
          : task.description;
      if (containsHtmlOrMarkdownTable(currentHtml)) {
        showToast(
          "Notes containing tables stay in Markdown or Preview mode so table formatting is preserved."
        );
        return;
      }
      if (editorMode === "markdown") {
        onUpdate({ ...task, description: currentHtml });
      }
      setEditorMode("rich");
      return;
    }

    if (nextMode === "markdown") {
      if (editorMode !== "markdown") {
        setMarkdownDraft(richHtmlToMarkdown(task.description));
      }
      setEditorMode("markdown");
      return;
    }

    // Preview mode
    if (editorMode === "markdown") {
      onUpdate({ ...task, description: markdownToRichHtml(markdownDraft) });
    }
    setEditorMode("preview");
  };

  const handleOpenTableBuilder = () => {
    setTableBuilder(createInitialTableBuilder());
  };

  const handleConfirmInsertTable = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!tableBuilder) return;

    const snippet = buildMarkdownFromTableBuilder(tableBuilder);
    const baseMd =
      editorMode === "markdown"
        ? markdownDraft
        : richHtmlToMarkdown(task.description);

    let nextMd: string;
    let caretAfter: number | null = null;
    if (editorMode === "markdown" && mdTextareaRef.current) {
      const el = mdTextareaRef.current;
      const start = el.selectionStart ?? baseMd.length;
      const end = el.selectionEnd ?? baseMd.length;
      const prefix =
        start > 0 && !baseMd.slice(0, start).endsWith("\n\n") ? "\n\n" : "";
      const suffix =
        end < baseMd.length && !baseMd.slice(end).startsWith("\n\n")
          ? "\n\n"
          : "";
      nextMd = `${baseMd.slice(0, start)}${prefix}${snippet}${suffix}${baseMd.slice(end)}`;
      caretAfter = start + prefix.length + snippet.length;
    } else {
      nextMd = baseMd.trim() ? `${baseMd.trim()}\n\n${snippet}` : snippet;
    }

    setMarkdownDraft(nextMd);
    onUpdate({ ...task, description: markdownToRichHtml(nextMd) });
    setTableBuilder(null);

    if (editorMode === "rich") {
      setEditorMode("markdown");
      showToast("Inserted table and switched to Markdown mode to preserve formatting.");
    } else if (caretAfter !== null && mdTextareaRef.current) {
      const pos = caretAfter;
      requestAnimationFrame(() => {
        mdTextareaRef.current?.focus();
        mdTextareaRef.current?.setSelectionRange(pos, pos);
      });
    }
  };

  // In Markdown source mode: pasting a URL over selected text wraps it as [selection](url)
  const handleMarkdownPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    if (end <= start) return;

    const clip = e.clipboardData.getData("text/plain") || "";
    const safeUrl = normalizeLinkUrl(clip);
    if (!safeUrl) return;

    e.preventDefault();
    const selected = markdownDraft.slice(start, end);
    const wrapped = `[${selected}](${safeUrl})`;
    const nextMd = markdownDraft.slice(0, start) + wrapped + markdownDraft.slice(end);
    setMarkdownDraft(nextMd);
    onUpdate({ ...task, description: markdownToRichHtml(nextMd) });
    showToast("Hyperlinked selected text.");
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + wrapped.length, start + wrapped.length);
    });
  };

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
  const templates = useMemo(
    () => settings.taskTemplates || [],
    [settings.taskTemplates]
  );
  const isTemplateMode = mode === "template";

  const hasNonEmptyHtml = (html: string) =>
    html.replace(/<[^>]*>/g, "").trim().length > 0;

  const existingTemplateMatch = useMemo(() => {
    const trimmed = task.name.trim().toLowerCase();
    if (!trimmed) return null;
    return (
      templates.find((t) => t.name.trim().toLowerCase() === trimmed) || null
    );
  }, [templates, task.name]);

  const saveAsTemplate = async () => {
    if (!task.name.trim()) {
      showToast("Enter a task name before saving a template.");
      return;
    }
    const tpl: TaskTemplate = {
      id: existingTemplateMatch?.id || crypto.randomUUID(),
      name: task.name.trim(),
      description: task.description || "",
      costs: (task.costs || []).map((c) => ({
        ...c,
        id: crypto.randomUUID(),
      })),
      assets: (task.assets || []).map((a) => ({
        ...a,
        id: crypto.randomUUID(),
      })),
    };
    await saveTaskTemplate(
      tpl,
      existingTemplateMatch
        ? existingTemplateMatch.id || existingTemplateMatch.name
        : undefined
    );
  };

  const loadTemplate = (templateKey: string) => {
    const tpl = templates.find((t) => (t.id || t.name) === templateKey);
    if (!tpl) return;

    const currentHasDesc = hasNonEmptyHtml(task.description || "");
    const tplHasDesc = hasNonEmptyHtml(tpl.description || "");
    const nextDesc =
      currentHasDesc && tplHasDesc
        ? `${task.description}<br/>${tpl.description}`
        : tplHasDesc
        ? tpl.description
        : task.description;

    const clonedCosts: CostItem[] = (tpl.costs || []).map((c) => ({
      ...c,
      id: crypto.randomUUID(),
    }));
    const clonedAssets: Asset[] = (tpl.assets || []).map((a) => ({
      ...a,
      id: crypto.randomUUID(),
    }));

    const nextCosts =
      clonedCosts.length > 0
        ? task.costs.length === 0
          ? clonedCosts
          : [...task.costs, ...clonedCosts]
        : task.costs;
    const nextAssets =
      clonedAssets.length > 0
        ? task.assets.length === 0
          ? clonedAssets
          : [...task.assets, ...clonedAssets]
        : task.assets;

    setRateDrafts({});
    setQtyDrafts({});

    onUpdate({
      ...task,
      name: tpl.name,
      description: nextDesc,
      costs: nextCosts,
      assets: nextAssets,
    });

    if (containsHtmlOrMarkdownTable(nextDesc)) {
      setMarkdownDraft(richHtmlToMarkdown(nextDesc));
      setEditorMode("markdown");
    } else if (editorMode === "markdown") {
      setMarkdownDraft(richHtmlToMarkdown(nextDesc));
    }

    const parts: string[] = [];
    if (clonedCosts.length > 0) {
      parts.push(
        `${clonedCosts.length} cost ${clonedCosts.length === 1 ? "item" : "items"}`
      );
    }
    if (clonedAssets.length > 0) {
      parts.push(
        `${clonedAssets.length} ${clonedAssets.length === 1 ? "asset" : "assets"}`
      );
    }
    showToast(
      parts.length > 0
        ? `Loaded template "${tpl.name}" (${parts.join(", ")}).`
        : `Loaded template "${tpl.name}".`
    );
  };

  return (
    <div className="space-y-4 w-full">
      {/* Row 1: Task Name + Optional Quick Load Template */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
        <div
          className={
            !isTemplateMode && templates.length > 0
              ? "sm:col-span-7 min-w-0"
              : "sm:col-span-12 min-w-0"
          }
        >
          <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300 mb-1.5">
            {isTemplateMode ? "Template name *" : "Task name"}
          </label>
          <OrvenInput
            size="lg"
            value={task.name}
            hasError={showErrors && !task.name.trim()}
            onChange={(e) => onUpdate({ ...task, name: e.target.value })}
            onClear={() => onUpdate({ ...task, name: "" })}
            clearTitle={isTemplateMode ? "Clear template name" : "Clear task name"}
            placeholder="e.g. Homepage Redesign & QA"
            autoFocus
          />
        </div>

        {!isTemplateMode && templates.length > 0 && (
          <div className="sm:col-span-5 min-w-0">
            <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300 mb-1.5">
              Quick load template
            </label>
            <OrvenSelect
              size="lg"
              value=""
              onChange={(val) => {
                if (val) loadTemplate(val);
              }}
              placeholder="Insert template..."
              options={templates.map((t) => {
                const count = (t.costs || []).length;
                const total = computeTemplateTotal(t);
                const sublabel =
                  count > 0
                    ? `${count} ${count === 1 ? "item" : "items"} · ${formatCurrencyAmount(
                        total,
                        currencySymbol
                      )}`
                    : "Notes only";
                return {
                  value: t.id || t.name,
                  label: t.name,
                  sublabel,
                };
              })}
            />
          </div>
        )}
      </div>

      {/* Row 2: Rich Text & Markdown Description / Notes */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
              Description &amp; notes
            </label>
            <IconActionButton
              size="xs"
              variant={showMarkdownTips ? "emerald" : "ghost"}
              tooltip="Toggle Markdown & link shortcuts guide"
              onClick={() => setShowMarkdownTips((v) => !v)}
            >
              <HelpCircle className="w-3.5 h-3.5" />
            </IconActionButton>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <SegmentedTabs<"rich" | "markdown" | "preview">
              size="xs"
              value={editorMode}
              onChange={handleModeSwitch}
              options={[
                {
                  value: "rich",
                  label: "Rich Text",
                  title: hasTableInDescription
                    ? "Unavailable while a Markdown table is present (use Markdown or Preview)"
                    : "Visual formatting with live Markdown shortcuts",
                },
                {
                  value: "markdown",
                  label: "Markdown",
                  title: "Edit raw Markdown source directly (supports GFM tables)",
                },
                {
                  value: "preview",
                  label: "Preview",
                  title: "Preview rendered notes, checklists, links, and tables",
                },
              ]}
              ariaLabel="Description editor mode"
            />
            {editorMode === "markdown" && (
              <ActionButton
                variant="glass"
                size="sm"
                tooltip="Build and insert a Markdown table"
                onClick={handleOpenTableBuilder}
              >
                <Table2 className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
                <span>Insert Table</span>
              </ActionButton>
            )}
            {!isTemplateMode && (
              <ActionButton
                variant="glass"
                size="sm"
                tooltip={
                  existingTemplateMatch
                    ? `Update saved template "${existingTemplateMatch.name}" with current notes, costs & assets`
                    : "Save full task (notes, cost breakdown & assets) as a reusable template"
                }
                onClick={saveAsTemplate}
              >
                <BookmarkPlus className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
                <span>
                  {existingTemplateMatch ? "Update Template" : "Save as Template"}
                </span>
              </ActionButton>
            )}
          </div>
        </div>

        <OrvenCollapse open={showMarkdownTips}>
          <div className="px-3 py-2 rounded-xl bg-slate-100/80 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/[0.06] flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[0.6875rem] text-slate-500 dark:text-zinc-400">
            {MARKDOWN_TIPS.map((tip) => (
              <span key={tip.syntax} className="inline-flex items-center gap-1">
                <code className="px-1.5 py-0.5 rounded bg-white dark:bg-white/[0.07] text-slate-800 dark:text-zinc-200 font-semibold">
                  {tip.syntax}
                </code>
                <span>{tip.desc}</span>
              </span>
            ))}
          </div>
        </OrvenCollapse>

        <AnimatePresence mode="wait" initial={false}>
          {editorMode === "rich" ? (
            <motion.div
              key="task-editor-rich"
              ref={quillWrapRef}
              onContextMenu={handleQuillContextMenu}
              initial={{ opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -3 }}
              transition={{ duration: 0.14, ease: ORVEN_EASE }}
              className="orven-quill-wrap"
            >
              <ReactQuill
                ref={quillRef}
                theme="snow"
                value={task.description}
                onChange={(content) => onUpdate({ ...task, description: content })}
                placeholder="Write notes or use Markdown (# heading, **bold**, - [ ] checklist, paste URL onto selected text)..."
                modules={quillModules}
              />
            </motion.div>
          ) : editorMode === "markdown" ? (
            <motion.div
              key="task-editor-markdown"
              initial={{ opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -3 }}
              transition={{ duration: 0.14, ease: ORVEN_EASE }}
              className="space-y-1.5"
            >
              <textarea
                ref={mdTextareaRef}
                rows={8}
                value={markdownDraft}
                onChange={(e) => {
                  const nextMd = e.target.value;
                  setMarkdownDraft(nextMd);
                  onUpdate({ ...task, description: markdownToRichHtml(nextMd) });
                }}
                onPaste={handleMarkdownPaste}
                placeholder="| Title | Link |&#10;| :--- | :--- |&#10;| Deliverable | [Open](https://example.com) |"
                className="w-full min-h-[11.5rem] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed orven-input placeholder:text-slate-400 dark:placeholder:text-zinc-500 resize-y"
              />
              {hasTableInDescription && (
                <p className="text-[0.6875rem] text-slate-500 dark:text-zinc-400">
                  Markdown table detected — rendered cleanly in{" "}
                  <button
                    type="button"
                    onClick={() => handleModeSwitch("preview")}
                    className="text-emerald-600 dark:text-emerald-400 font-medium hover:underline cursor-pointer"
                  >
                    Preview
                  </button>
                  , Bill Editor, and HTML/PDF exports.
                </p>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="task-editor-preview"
              initial={{ opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -3 }}
              transition={{ duration: 0.14, ease: ORVEN_EASE }}
              onClick={(e) => {
                const anchor = (e.target as HTMLElement | null)?.closest("a");
                if (anchor?.getAttribute("href")) {
                  e.preventDefault();
                  backendService.openExternalUrl(anchor.getAttribute("href")!);
                }
              }}
              className="h-[11.5rem] min-h-[9.25rem] max-h-[38rem] resize-y overflow-y-auto rounded-xl px-3.5 py-3 orven-subpanel"
            >
              {renderRichDescriptionHtml(task.description).trim() ? (
                <div
                  className="orven-rich-content text-xs sm:text-[0.8125rem] text-slate-700 dark:text-zinc-200 leading-relaxed"
                  dangerouslySetInnerHTML={{
                    __html: renderRichDescriptionHtml(task.description),
                  }}
                />
              ) : (
                <p className="text-xs text-slate-400 dark:text-zinc-500">
                  Nothing to preview yet. Switch to Rich Text or Markdown to add notes.
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Row 3: Cost Breakdown (Orven Recessed Subpanel with Inline Math) */}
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
            expression={
              task.costs.length > 0
                ? `${task.costs.length} line${task.costs.length === 1 ? "" : "s"}`
                : ""
            }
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
          <div className="space-y-2.5">
            {/* Column Headers (md+) */}
            <div className="hidden md:grid md:grid-cols-12 gap-2 px-0.5 text-xs font-medium text-slate-500 dark:text-zinc-400">
              <span className="col-span-4">Line item</span>
              <span className="col-span-2">Rate (math)</span>
              <span className="col-span-2">Qty</span>
              <span className="col-span-2">Unit</span>
              <span className="col-span-2 text-right pr-8">Subtotal</span>
            </div>

            <AnimatePresence initial={false}>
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
                <motion.div
                  key={cost.id}
                  initial={{ opacity: 0, height: 0, overflow: "hidden" }}
                  animate={{
                    opacity: 1,
                    height: "auto",
                    transitionEnd: { overflow: "visible" },
                  }}
                  exit={{ opacity: 0, height: 0, overflow: "hidden" }}
                  transition={ORVEN_COLLAPSE}
                  className="space-y-1.5 md:space-y-1 p-2.5 md:p-0 rounded-xl md:rounded-none bg-white/50 dark:bg-white/[0.02] md:bg-transparent md:dark:bg-transparent"
                >
                  <div className="grid grid-cols-2 md:grid-cols-12 gap-2 items-center">
                    <div className="col-span-2 md:col-span-4 min-w-0">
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

                    <div className="col-span-1 md:col-span-2 min-w-0">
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

                    <div className="col-span-1 md:col-span-2 min-w-0">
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

                    <div className="col-span-1 md:col-span-2 min-w-0">
                      <OrvenSelect
                        size="md"
                        value={currentUnit}
                        onChange={(val) => updateCostItem(cost.id, "unit", val)}
                        options={unitOptions}
                        placeholder="Unit"
                      />
                    </div>

                    <div className="col-span-1 md:col-span-2 flex items-center justify-end gap-2 min-w-0">
                      <span className="text-xs font-semibold tabular-nums text-slate-900 dark:text-white truncate">
                        {currencySymbol}
                        {lineTotal.toFixed(2)}
                      </span>
                      <IconActionButton
                        size="sm"
                        variant="danger"
                        onClick={() => removeCostItem(cost.id)}
                        tooltip="Remove cost item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </IconActionButton>
                    </div>
                  </div>

                  <OrvenCollapse
                    open={Boolean(rateEval.isValid && rateEval.hasOperators)}
                  >
                    <div className="pl-1 pt-0.5">
                      <FormulaBadge
                        expression={rateEval.normalizedExpr}
                        result={`${currencySymbol}${rateEval.value.toFixed(2)}`}
                      />
                    </div>
                  </OrvenCollapse>
                </motion.div>
              );
            })}
            </AnimatePresence>
          </div>
        )}

        <ActionButton
          variant="glass"
          size="sm"
          tooltip="Add a billable rate line item (supports inline math like 75 * 1.5)"
          onClick={addCostItem}
        >
          <Plus className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
          <span>Add Cost Item</span>
        </ActionButton>
      </OrvenSubpanel>

      {/* Row 4: Deliverable Assets (Orven Recessed Subpanel) */}
      <OrvenSubpanel className="space-y-3">
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200/70 dark:border-white/[0.06]">
          <div className="flex items-center gap-2 min-w-0">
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
            <AnimatePresence initial={false}>
              {task.assets.map((asset) => (
                <motion.div
                  key={asset.id}
                  initial={{ opacity: 0, height: 0, overflow: "hidden" }}
                  animate={{
                    opacity: 1,
                    height: "auto",
                    transitionEnd: { overflow: "visible" },
                  }}
                  exit={{ opacity: 0, height: 0, overflow: "hidden" }}
                  transition={ORVEN_COLLAPSE}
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
                      tooltip="Remove asset link"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </IconActionButton>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}

        <ActionButton
          variant="glass"
          size="sm"
          tooltip="Attach a Figma, GitHub, Drive, or live preview link to this deliverable"
          onClick={addAsset}
        >
          <Plus className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
          <span>Add Asset Link</span>
        </ActionButton>
      </OrvenSubpanel>

      {/* Portaled Quill Toolbar Tooltip */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {toolbarTip && (
              <motion.div
                key="quill-toolbar-tip-pos"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.11, ease: ORVEN_EASE }}
                style={{
                  position: "fixed",
                  left: `${Math.max(12, Math.min(window.innerWidth - 12, toolbarTip.x))}px`,
                  top: `${Math.max(12, toolbarTip.y - 8)}px`,
                  transform: "translate(-50%, -100%)",
                }}
                className="z-[10025] pointer-events-none"
              >
                <motion.div
                  role="tooltip"
                  initial={{ y: 4, scale: 0.96 }}
                  animate={{ y: 0, scale: 1 }}
                  exit={{ y: 4, scale: 0.96 }}
                  transition={{ duration: 0.11, ease: ORVEN_EASE }}
                  className="px-2.5 py-1.5 rounded-lg text-[0.71875rem] leading-snug font-medium text-white bg-slate-900/95 dark:bg-[#1a1e28]/95 dark:text-zinc-100 border border-slate-700/60 dark:border-white/[0.12] shadow-lg backdrop-blur-md flex items-center gap-2 whitespace-nowrap"
                >
                  <span>{toolbarTip.label}</span>
                  {toolbarTip.shortcut && (
                    <kbd className="px-1.5 py-0.5 rounded text-[0.625rem] leading-none font-sans font-semibold bg-white/15 text-slate-100 border border-white/15">
                      {toolbarTip.shortcut}
                    </kbd>
                  )}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Portaled Orven Visual Table Builder Dialog */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {tableBuilder && (
              <motion.div
                key="table-builder-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14, ease: "easeOut" }}
                className="fixed inset-0 z-[9995] flex items-center justify-center p-4 bg-slate-900/45 dark:bg-black/70 backdrop-blur-[2px]"
                onMouseDown={(e) => {
                  if (e.target === e.currentTarget) setTableBuilder(null);
                }}
              >
                <motion.form
                  role="dialog"
                  aria-modal="true"
                  aria-label="Insert Table"
                  onSubmit={handleConfirmInsertTable}
                  onClick={(e) => e.stopPropagation()}
                  initial={{ opacity: 0, y: 10, scale: 0.975 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.985 }}
                  transition={ORVEN_MEDIUM}
                  className="w-full max-w-2xl max-h-[85dvh] flex flex-col overflow-hidden rounded-2xl orven-card shadow-[0_24px_64px_-16px_rgba(0,0,0,0.75)] border border-slate-200/90 dark:border-white/[0.1]"
                >
              <div className="flex items-center justify-between gap-2 px-5 py-3.5 border-b border-slate-200/70 dark:border-white/[0.06] shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                    <Table2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Insert Table
                    </h4>
                    <p className="text-[0.6875rem] text-slate-500 dark:text-zinc-400">
                      Cells support inline Markdown like [Link](https://...) and **bold**
                    </p>
                  </div>
                </div>
                <IconActionButton
                  size="sm"
                  tooltip="Close"
                  shortcut="Esc"
                  onClick={() => setTableBuilder(null)}
                >
                  <X className="w-3.5 h-3.5" />
                </IconActionButton>
              </div>

              <div className="p-4 sm:p-5 space-y-3 overflow-y-auto flex-1 min-h-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-slate-500 dark:text-zinc-400 tabular-nums">
                    {tableBuilder.headers.length} columns × {tableBuilder.rows.length} rows
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <ActionButton
                      variant="glass"
                      size="sm"
                      disabled={tableBuilder.headers.length >= 6}
                      onClick={() =>
                        setTableBuilder((prev) =>
                          prev
                            ? {
                                headers: [
                                  ...prev.headers,
                                  `Column ${prev.headers.length + 1}`,
                                ],
                                aligns: [...prev.aligns, "left"],
                                rows: prev.rows.map((r) => [...r, ""]),
                              }
                            : prev
                        )
                      }
                    >
                      <Plus className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Add Column</span>
                    </ActionButton>
                    <ActionButton
                      variant="glass"
                      size="sm"
                      disabled={tableBuilder.rows.length >= 20}
                      onClick={() =>
                        setTableBuilder((prev) =>
                          prev
                            ? {
                                ...prev,
                                rows: [
                                  ...prev.rows,
                                  Array(prev.headers.length).fill(""),
                                ],
                              }
                            : prev
                        )
                      }
                    >
                      <Plus className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Add Row</span>
                    </ActionButton>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-white/[0.08]">
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100/80 dark:bg-white/[0.04]">
                        {tableBuilder.headers.map((header, colIdx) => (
                          <th
                            key={colIdx}
                            className="p-2 border-b border-slate-200/80 dark:border-white/[0.08] min-w-[8.5rem]"
                          >
                            <div className="flex items-center gap-1">
                              <input
                                type="text"
                                value={header}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setTableBuilder((prev) =>
                                    prev
                                      ? {
                                          ...prev,
                                          headers: prev.headers.map((h, i) =>
                                            i === colIdx ? val : h
                                          ),
                                        }
                                      : prev
                                  );
                                }}
                                placeholder={`Column ${colIdx + 1}`}
                                className="w-full min-w-0 h-7 px-2 rounded-md orven-input text-xs font-semibold"
                              />
                              {tableBuilder.headers.length > 1 && (
                                <IconActionButton
                                  size="xs"
                                  variant="danger"
                                  tooltip="Remove column"
                                  onClick={() =>
                                    setTableBuilder((prev) =>
                                      prev
                                        ? {
                                            headers: prev.headers.filter(
                                              (_, i) => i !== colIdx
                                            ),
                                            aligns: prev.aligns.filter(
                                              (_, i) => i !== colIdx
                                            ),
                                            rows: prev.rows.map((r) =>
                                              r.filter((_, i) => i !== colIdx)
                                            ),
                                          }
                                        : prev
                                    )
                                  }
                                >
                                  <X className="w-3 h-3" />
                                </IconActionButton>
                              )}
                            </div>
                          </th>
                        ))}
                        <th className="w-8 border-b border-slate-200/80 dark:border-white/[0.08]" />
                      </tr>
                    </thead>
                    <tbody>
                      {tableBuilder.rows.map((row, rowIdx) => (
                        <tr
                          key={rowIdx}
                          className="border-b last:border-b-0 border-slate-200/60 dark:border-white/[0.05]"
                        >
                          {tableBuilder.headers.map((_, colIdx) => (
                            <td key={colIdx} className="p-1.5">
                              <input
                                type="text"
                                value={row[colIdx] || ""}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setTableBuilder((prev) =>
                                    prev
                                      ? {
                                          ...prev,
                                          rows: prev.rows.map((r, ri) =>
                                            ri === rowIdx
                                              ? r.map((c, ci) =>
                                                  ci === colIdx ? val : c
                                                )
                                              : r
                                          ),
                                        }
                                      : prev
                                  );
                                }}
                                placeholder="Cell value..."
                                className="w-full min-w-0 h-7 px-2 rounded-md orven-input text-xs"
                              />
                            </td>
                          ))}
                          <td className="p-1.5 text-center">
                            {tableBuilder.rows.length > 1 && (
                              <IconActionButton
                                size="xs"
                                variant="danger"
                                tooltip="Remove row"
                                onClick={() =>
                                  setTableBuilder((prev) =>
                                    prev
                                      ? {
                                          ...prev,
                                          rows: prev.rows.filter(
                                            (_, ri) => ri !== rowIdx
                                          ),
                                        }
                                      : prev
                                  )
                                }
                              >
                                <Trash2 className="w-3 h-3" />
                              </IconActionButton>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-slate-200/70 dark:border-white/[0.06] bg-slate-50/70 dark:bg-black/20 shrink-0">
                <ActionButton
                  variant="glass"
                  size="sm"
                  onClick={() => setTableBuilder(null)}
                >
                  Cancel
                </ActionButton>
                  <ActionButton type="submit" variant="pearl" size="sm">
                    <Table2 className="w-3.5 h-3.5" />
                    <span>Insert Table</span>
                  </ActionButton>
                </div>
              </motion.form>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Portaled Orven Add / Edit Link Dialog */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {linkDialog && (
              <motion.div
                key="link-dialog-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14, ease: "easeOut" }}
                className="fixed inset-0 z-[9995] flex items-center justify-center p-4 bg-slate-900/45 dark:bg-black/70 backdrop-blur-[2px]"
                onMouseDown={(e) => {
                  if (e.target === e.currentTarget) setLinkDialog(null);
                }}
              >
                <motion.form
                  role="dialog"
                  aria-modal="true"
                  aria-label={linkDialog.isEditingExisting ? "Edit Link" : "Insert Link"}
                  onSubmit={handleSaveLinkDialog}
                  onClick={(e) => e.stopPropagation()}
                  initial={{ opacity: 0, y: 10, scale: 0.975 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.985 }}
                  transition={ORVEN_MEDIUM}
                  className="w-full max-w-md rounded-2xl orven-card p-5 space-y-4 shadow-[0_24px_64px_-16px_rgba(0,0,0,0.75)] border border-slate-200/90 dark:border-white/[0.1]"
                >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                    <Link2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {linkDialog.isEditingExisting ? "Edit Link" : "Insert Link"}
                    </h4>
                    <p className="text-[0.6875rem] text-slate-500 dark:text-zinc-400">
                      Supports http://, https://, and mailto: URLs
                    </p>
                  </div>
                </div>
                <IconActionButton
                  size="sm"
                  tooltip="Close"
                  shortcut="Esc"
                  onClick={() => setLinkDialog(null)}
                >
                  <X className="w-3.5 h-3.5" />
                </IconActionButton>
              </div>

              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-600 dark:text-zinc-300">
                    Link text
                  </label>
                  <OrvenInput
                    size="md"
                    value={linkDialog.text}
                    onChange={(e) =>
                      setLinkDialog({ ...linkDialog, text: e.target.value })
                    }
                    placeholder="Display text (defaults to URL)"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-600 dark:text-zinc-300">
                    URL *
                  </label>
                  <OrvenInput
                    size="md"
                    inputRef={linkUrlInputRef}
                    leftIcon={<Link2 className="w-3.5 h-3.5" />}
                    value={linkDialog.url}
                    hasError={linkUrlError}
                    onChange={(e) => {
                      setLinkUrlError(false);
                      setLinkDialog({ ...linkDialog, url: e.target.value });
                    }}
                    onClear={() => setLinkDialog({ ...linkDialog, url: "" })}
                    placeholder="https://example.com"
                  />
                  {linkUrlError && (
                    <p className="text-[0.6875rem] text-rose-500 dark:text-rose-400">
                      Enter a valid http://, https://, or mailto: address.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-white/[0.06]">
                <div>
                  {linkDialog.isEditingExisting && (
                    <ActionButton
                      variant="danger"
                      size="sm"
                      tooltip="Unlink text while keeping the words"
                      onClick={handleRemoveLinkDialog}
                    >
                      <Unlink className="w-3.5 h-3.5" />
                      <span>Remove Link</span>
                    </ActionButton>
                  )}
                </div>
                <div className="flex items-center gap-2 ml-auto">
                  <ActionButton
                    variant="glass"
                    size="sm"
                    onClick={() => setLinkDialog(null)}
                  >
                    Cancel
                  </ActionButton>
                  <ActionButton type="submit" variant="pearl" size="sm">
                    {linkDialog.isEditingExisting ? "Update Link" : "Apply Link"}
                  </ActionButton>
                </div>
              </div>
                </motion.form>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
};
