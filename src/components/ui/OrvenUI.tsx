/* eslint-disable react-refresh/only-export-components */
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Info,
  X,
} from "lucide-react";
import {
  ORVEN_COLLAPSE,
  ORVEN_EASE,
  ORVEN_FAST,
  ORVEN_MEDIUM,
  ORVEN_SPRING,
} from "../../utils/motion";

/**
 * ============================================================================
 * WorkBills Reusable Component & Element Library (Orven Design System)
 * Orven Obsidian (Dark) & Alabaster (Light) Design System
 * ============================================================================
 */

export type GlowVariant = "none" | "emerald" | "amber" | "rose";

interface SurfaceCardProps {
  children: React.ReactNode;
  glow?: GlowVariant;
  className?: string;
  noPadding?: boolean;
}

export const SurfaceCard: React.FC<SurfaceCardProps> = ({
  children,
  glow = "none",
  className = "",
  noPadding = false,
}) => {
  const glowClass =
    glow === "emerald"
      ? "orven-glow-emerald"
      : glow === "amber"
      ? "orven-glow-amber"
      : glow === "rose"
      ? "orven-glow-rose"
      : "";

  return (
    <div
      className={`orven-card min-w-0 rounded-2xl ${glowClass} ${
        noPadding ? "" : "fl-panel"
      } ${className}`}
    >
      {children}
    </div>
  );
};

/**
 * Smooth height + opacity collapsible wrapper (clips during motion, opens overflow once settled)
 */
export const OrvenCollapse: React.FC<{
  open: boolean;
  children: React.ReactNode;
  className?: string;
}> = ({ open, children, className = "" }) => {
  const [allowOverflow, setAllowOverflow] = useState(open);

  useEffect(() => {
    if (!open) setAllowOverflow(false);
  }, [open]);

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={ORVEN_COLLAPSE}
          onAnimationStart={() => setAllowOverflow(false)}
          onAnimationComplete={() => {
            if (open) setAllowOverflow(true);
          }}
          style={{ overflow: allowOverflow ? "visible" : "hidden" }}
          className={className}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/**
 * ============================================================================
 * Orven Accessible Tooltip (WCAG 1.4.13: Hoverable, Dismissible, Persistent)
 * Supports descriptive text plus optional keyboard shortcut pill.
 * ============================================================================
 */
export interface OrvenTooltipProps {
  content?: React.ReactNode;
  shortcut?: string;
  side?: "top" | "bottom" | "left" | "right";
  delay?: number;
  disabled?: boolean;
  children: React.ReactElement;
}

export const OrvenTooltip: React.FC<OrvenTooltipProps> = ({
  content,
  shortcut,
  side = "top",
  delay = 260,
  disabled = false,
  children,
}) => {
  const tooltipId = useId();
  const [open, setOpen] = useState(false);
  const anchorElRef = useRef<HTMLElement | null>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const showTimerRef = useRef<number | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const [coords, setCoords] = useState<{
    left: number;
    top: number;
    resolvedSide: "top" | "bottom" | "left" | "right";
    ready: boolean;
  }>({ left: 0, top: 0, resolvedSide: side, ready: false });

  const hasContent = Boolean(content || shortcut) && !disabled;

  const clearTimers = useCallback(() => {
    if (showTimerRef.current !== null) {
      window.clearTimeout(showTimerRef.current);
      showTimerRef.current = null;
    }
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const scheduleShow = useCallback(
    (el: HTMLElement, immediate = false) => {
      if (!hasContent) return;
      anchorElRef.current = el;
      clearTimers();
      if (immediate) {
        setOpen(true);
      } else {
        showTimerRef.current = window.setTimeout(() => {
          setOpen(true);
        }, delay);
      }
    },
    [hasContent, clearTimers, delay]
  );

  const scheduleHide = useCallback(
    (graceMs = 95) => {
      clearTimers();
      if (graceMs <= 0) {
        setOpen(false);
      } else {
        hideTimerRef.current = window.setTimeout(() => {
          setOpen(false);
        }, graceMs);
      }
    },
    [clearTimers]
  );

  useEffect(() => () => clearTimers(), [clearTimers]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };
    const onScrollOrResize = () => setOpen(false);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScrollOrResize, true);
    window.addEventListener("resize", onScrollOrResize);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScrollOrResize, true);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open || !anchorElRef.current || !tipRef.current) return;
    const anchor = anchorElRef.current.getBoundingClientRect();
    const tip = tipRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pad = 8;
    const gap = 7;

    let resolvedSide = side;
    if (side === "top" && anchor.top - gap - tip.height < pad) {
      resolvedSide = "bottom";
    } else if (side === "bottom" && anchor.bottom + gap + tip.height > vh - pad) {
      resolvedSide = "top";
    } else if (side === "left" && anchor.left - gap - tip.width < pad) {
      resolvedSide = "right";
    } else if (side === "right" && anchor.right + gap + tip.width > vw - pad) {
      resolvedSide = "left";
    }

    let left = 0;
    let top = 0;
    if (resolvedSide === "top") {
      left = anchor.left + anchor.width / 2 - tip.width / 2;
      top = anchor.top - gap - tip.height;
    } else if (resolvedSide === "bottom") {
      left = anchor.left + anchor.width / 2 - tip.width / 2;
      top = anchor.bottom + gap;
    } else if (resolvedSide === "left") {
      left = anchor.left - gap - tip.width;
      top = anchor.top + anchor.height / 2 - tip.height / 2;
    } else {
      left = anchor.right + gap;
      top = anchor.top + anchor.height / 2 - tip.height / 2;
    }

    left = Math.max(pad, Math.min(vw - pad - tip.width, left));
    top = Math.max(pad, Math.min(vh - pad - tip.height, top));
    setCoords({ left, top, resolvedSide, ready: true });
  }, [open, side, content, shortcut]);

  if (!hasContent) return children;

  const childProps = children.props as Record<string, unknown>;
  const cloned = React.cloneElement(children, {
    "aria-describedby": open
      ? [childProps["aria-describedby"], tooltipId].filter(Boolean).join(" ")
      : childProps["aria-describedby"],
    onMouseEnter: (e: React.MouseEvent<HTMLElement>) => {
      (childProps.onMouseEnter as ((ev: React.MouseEvent<HTMLElement>) => void) | undefined)?.(e);
      scheduleShow(e.currentTarget, false);
    },
    onMouseLeave: (e: React.MouseEvent<HTMLElement>) => {
      (childProps.onMouseLeave as ((ev: React.MouseEvent<HTMLElement>) => void) | undefined)?.(e);
      scheduleHide(95);
    },
    onFocus: (e: React.FocusEvent<HTMLElement>) => {
      (childProps.onFocus as ((ev: React.FocusEvent<HTMLElement>) => void) | undefined)?.(e);
      if (e.currentTarget.matches?.(":focus-visible")) {
        scheduleShow(e.currentTarget, true);
      }
    },
    onBlur: (e: React.FocusEvent<HTMLElement>) => {
      (childProps.onBlur as ((ev: React.FocusEvent<HTMLElement>) => void) | undefined)?.(e);
      scheduleHide(0);
    },
    onMouseDown: (e: React.MouseEvent<HTMLElement>) => {
      (childProps.onMouseDown as ((ev: React.MouseEvent<HTMLElement>) => void) | undefined)?.(e);
      scheduleHide(0);
    },
  });

  const offsetX =
    coords.resolvedSide === "left"
      ? 4
      : coords.resolvedSide === "right"
      ? -4
      : 0;
  const offsetY =
    coords.resolvedSide === "top"
      ? 4
      : coords.resolvedSide === "bottom"
      ? -4
      : 0;

  return (
    <>
      {cloned}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                ref={tipRef}
                id={tooltipId}
                role="tooltip"
                onMouseEnter={clearTimers}
                onMouseLeave={() => scheduleHide(60)}
                initial={{ opacity: 0, x: offsetX, y: offsetY, scale: 0.97 }}
                animate={{
                  opacity: coords.ready ? 1 : 0,
                  x: 0,
                  y: 0,
                  scale: 1,
                }}
                exit={{ opacity: 0, x: offsetX, y: offsetY, scale: 0.97 }}
                transition={{ duration: 0.12, ease: ORVEN_EASE }}
                style={{
                  position: "fixed",
                  left: `${coords.left}px`,
                  top: `${coords.top}px`,
                  pointerEvents: coords.ready ? "auto" : "none",
                }}
                className="z-[10020] max-w-[min(19rem,calc(100vw-1rem))] px-2.5 py-1.5 rounded-lg text-[0.71875rem] leading-snug font-medium text-white bg-slate-900/95 dark:bg-[#1a1e28]/95 dark:text-zinc-100 border border-slate-700/60 dark:border-white/[0.12] shadow-[0_10px_28px_-6px_rgba(0,0,0,0.55)] backdrop-blur-md flex items-center gap-2 select-none"
              >
                {content && (
                  <span className="min-w-0 break-words">{content}</span>
                )}
                {shortcut && (
                  <kbd className="shrink-0 px-1.5 py-0.5 rounded text-[0.625rem] leading-none font-sans font-semibold bg-white/15 text-slate-100 dark:bg-white/[0.1] dark:text-zinc-200 border border-white/15">
                    {shortcut}
                  </kbd>
                )}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
};

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "pearl" | "glass" | "emerald" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
  tooltip?: React.ReactNode;
  shortcut?: string;
  tooltipSide?: "top" | "bottom" | "left" | "right";
  children: React.ReactNode;
}

export const ActionButton: React.FC<ButtonProps> = ({
  variant = "glass",
  size = "md",
  className = "",
  type = "button",
  tooltip,
  shortcut,
  tooltipSide = "top",
  title,
  children,
  ...restProps
}) => {
  const hasCustomPx = /\b!?px-/.test(className);
  const sizeClass =
    size === "sm"
      ? `h-7 py-1 ${hasCustomPx ? "" : "px-2.5"} text-xs rounded-lg gap-1.5`
      : size === "lg"
      ? `fl-input ${hasCustomPx ? "" : "px-4"} font-medium rounded-xl gap-2`
      : `h-8 py-1.5 ${hasCustomPx ? "" : "px-3"} text-xs font-medium rounded-lg gap-1.5`;

  const variantClass =
    variant === "pearl"
      ? "orven-btn-pearl font-semibold"
      : variant === "emerald"
      ? "bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:bg-emerald-400/15 dark:hover:bg-emerald-400/25 dark:text-emerald-300 font-semibold"
      : variant === "danger"
      ? "bg-rose-500/15 hover:bg-rose-500/20 text-rose-600 dark:text-rose-300 font-medium"
      : variant === "ghost"
      ? "text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/[0.06]"
      : "orven-btn-glass";

  const resolvedTooltip = tooltip ?? title;
  const buttonEl = (
    <button
      {...restProps}
      type={type}
      className={`inline-flex items-center justify-center shrink-0 whitespace-nowrap cursor-pointer select-none transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-900/35 dark:focus-visible:ring-white/35 focus-visible:ring-offset-0 disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 ${sizeClass} ${variantClass} ${className}`}
    >
      {children}
    </button>
  );

  if (resolvedTooltip || shortcut) {
    return (
      <OrvenTooltip content={resolvedTooltip} shortcut={shortcut} side={tooltipSide}>
        {buttonEl}
      </OrvenTooltip>
    );
  }
  return buttonEl;
};

interface IconActionButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "glass" | "pearl" | "emerald" | "danger" | "amber" | "ghost";
  size?: "xs" | "sm" | "md";
  tooltip?: React.ReactNode;
  shortcut?: string;
  tooltipSide?: "top" | "bottom" | "left" | "right";
  children: React.ReactNode;
}

export const IconActionButton: React.FC<IconActionButtonProps> = ({
  variant = "glass",
  size = "md",
  className = "",
  type = "button",
  tooltip,
  shortcut,
  tooltipSide = "top",
  title,
  children,
  ...restProps
}) => {
  const sizeClass =
    size === "xs"
      ? "w-6 h-6 rounded-md"
      : size === "sm"
      ? "w-7 h-7 rounded-lg"
      : "w-8 h-8 p-1.5 rounded-lg";

  const variantClass =
    variant === "pearl"
      ? "bg-slate-900 text-white hover:bg-slate-800 dark:bg-white/[0.09] dark:hover:bg-white/[0.15] dark:text-zinc-100"
      : variant === "emerald"
      ? "bg-emerald-500/15 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
      : variant === "danger"
      ? "text-slate-400 dark:text-zinc-500 hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-400"
      : variant === "amber"
      ? "text-slate-400 dark:text-zinc-500 hover:bg-amber-500/15 hover:text-amber-600 dark:hover:text-amber-300"
      : variant === "ghost"
      ? "text-slate-400 dark:text-zinc-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/[0.06]"
      : "text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/[0.07]";

  const resolvedTooltip = tooltip ?? title;
  const buttonEl = (
    <button
      {...restProps}
      type={type}
      aria-label={
        restProps["aria-label"] ||
        (typeof resolvedTooltip === "string" ? resolvedTooltip : undefined)
      }
      className={`${sizeClass} ${variantClass} inline-flex items-center justify-center shrink-0 cursor-pointer select-none transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-900/35 dark:focus-visible:ring-white/35 disabled:opacity-40 disabled:cursor-not-allowed ${className}`}
    >
      {children}
    </button>
  );

  if (resolvedTooltip || shortcut) {
    return (
      <OrvenTooltip content={resolvedTooltip} shortcut={shortcut} side={tooltipSide}>
        {buttonEl}
      </OrvenTooltip>
    );
  }
  return buttonEl;
};

export interface SegmentedTabItem<T extends string = string> {
  value: T;
  label: string;
  dotColor?: string;
  badge?: string | number;
  title?: string;
}

interface SegmentedTabsProps<T extends string = string> {
  value: T;
  onChange: (value: T) => void;
  options: SegmentedTabItem<T>[];
  size?: "xs" | "sm" | "md";
  tone?: "pearl" | "emerald";
  ariaLabel?: string;
  className?: string;
}

export function SegmentedTabs<T extends string = string>({
  value,
  onChange,
  options,
  size = "sm",
  tone = "pearl",
  ariaLabel,
  className = "",
}: SegmentedTabsProps<T>) {
  const groupId = useId();
  const radiusCls = size === "xs" ? "rounded-md" : "rounded-lg";
  const itemPad =
    size === "xs"
      ? "px-2.5 py-1 rounded-md text-[0.6875rem] leading-tight"
      : size === "md"
      ? "px-3 py-1.5 rounded-lg text-xs"
      : "px-2.5 py-1 rounded-lg text-xs";

  const activePillBg =
    tone === "emerald"
      ? "bg-emerald-500/15 dark:bg-emerald-400/15 shadow-sm"
      : "bg-white shadow-[0_1px_2px_rgba(15,23,42,0.08)] dark:bg-[#1e222b] dark:shadow-[0_1px_2px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.07)]";

  const activeTextCls =
    tone === "emerald"
      ? "text-emerald-800 dark:text-emerald-300 font-semibold"
      : "text-slate-900 dark:text-white font-semibold";

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={`inline-flex flex-wrap items-center gap-0.5 p-1 rounded-xl bg-slate-200/70 dark:bg-[#090b0e] border border-slate-300/40 dark:border-white/[0.055] ${className}`}
    >
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            aria-pressed={active}
            title={opt.title || opt.label}
            className={`relative ${itemPad} inline-flex items-center justify-center gap-1.5 font-medium whitespace-nowrap cursor-pointer select-none transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-900/35 dark:focus-visible:ring-white/35 ${
              active
                ? activeTextCls
                : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200"
            }`}
          >
            {active && (
              <motion.span
                layoutId={`orven-seg-${groupId}`}
                transition={ORVEN_SPRING}
                aria-hidden="true"
                className={`absolute inset-0 ${radiusCls} ${activePillBg}`}
              />
            )}
            <span className="relative z-10 inline-flex items-center justify-center gap-1.5">
              {opt.dotColor && (
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: opt.dotColor }}
                />
              )}
              <span>{opt.label}</span>
              {opt.badge !== undefined && (
                <span className="px-1.5 py-0.5 rounded text-[0.625rem] leading-none tabular-nums bg-black/5 dark:bg-white/[0.08]">
                  {opt.badge}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

interface OrvenInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  size?: "sm" | "md" | "lg";
  leftIcon?: React.ReactNode;
  rightAdornment?: React.ReactNode;
  onClear?: () => void;
  clearTitle?: string;
  containerClassName?: string;
  inputRef?: React.RefObject<HTMLInputElement>;
  hasError?: boolean;
}

export const OrvenInput: React.FC<OrvenInputProps> = ({
  size = "lg",
  leftIcon,
  rightAdornment,
  onClear,
  clearTitle = "Clear input",
  containerClassName = "",
  className = "",
  inputRef,
  hasError = false,
  value,
  ...restProps
}) => {
  const hasValue =
    value !== undefined && value !== null && String(value).length > 0;
  const showClear = Boolean(onClear && hasValue && !restProps.disabled);

  const sizeCls =
    size === "sm"
      ? "h-8 text-xs rounded-lg"
      : size === "md"
      ? "h-9 text-xs rounded-xl"
      : "fl-input rounded-xl";

  const plCls = leftIcon ? "pl-9" : "pl-3";
  const prCls =
    showClear && rightAdornment
      ? "pr-14"
      : showClear || rightAdornment
      ? "pr-8"
      : "pr-3";

  return (
    <div className={`relative flex items-center ${containerClassName}`}>
      {leftIcon && (
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 pointer-events-none flex items-center">
          {leftIcon}
        </span>
      )}
      <input
        ref={inputRef}
        value={value}
        {...restProps}
        className={`w-full min-w-0 ${sizeCls} ${plCls} ${prCls} orven-input placeholder:text-slate-400 dark:placeholder:text-zinc-500 ${
          hasError ? "!border-rose-500/70 ring-2 ring-rose-500/20" : ""
        } ${className}`}
      />
      {showClear && (
        <button
          type="button"
          onClick={onClear}
          title={clearTitle}
          aria-label={clearTitle}
          className={`absolute ${
            rightAdornment ? "right-8" : "right-2.5"
          } top-1/2 -translate-y-1/2 p-0.5 rounded text-slate-400 hover:text-slate-900 dark:text-zinc-500 dark:hover:text-white cursor-pointer transition-colors`}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
      {rightAdornment && (
        <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 pointer-events-none flex items-center">
          {rightAdornment}
        </span>
      )}
    </div>
  );
};

export const OrvenSwitch: React.FC<{
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  ariaLabel?: string;
}> = ({ checked, onCheckedChange, ariaLabel }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    onClick={() => onCheckedChange(!checked)}
    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors duration-200 ${
      checked
        ? "bg-emerald-500 dark:bg-emerald-500 justify-end"
        : "bg-slate-300 dark:bg-white/[0.12] justify-start"
    }`}
  >
    <motion.span
      layout
      transition={ORVEN_SPRING}
      className="pointer-events-none block h-5 w-5 rounded-full bg-white shadow-sm"
    />
  </button>
);

interface SectionHeaderProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  icon,
  title,
  description,
  badge,
  actions,
  className = "",
}) => (
  <div
    className={`flex flex-wrap items-center justify-between gap-2.5 ${className}`}
  >
    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center gap-2">
        {icon && (
          <span className="text-emerald-600 dark:text-emerald-400 shrink-0 flex items-center">
            {icon}
          </span>
        )}
        <h3 className="text-[0.9375rem] font-semibold tracking-tight text-slate-900 dark:text-white break-words">
          {title}
        </h3>
        {badge}
      </div>
      {description && (
        <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
          {description}
        </p>
      )}
    </div>
    {actions && (
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {actions}
      </div>
    )}
  </div>
);

export const EmptyStateBox: React.FC<{
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}> = ({ title, subtitle, icon, action, className = "" }) => (
  <div
    className={`py-10 px-4 text-center flex flex-col items-center justify-center gap-1.5 text-slate-400 dark:text-zinc-500 ${className}`}
  >
    {icon && (
      <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/[0.04] flex items-center justify-center text-slate-500 dark:text-zinc-400 mb-1">
        {icon}
      </div>
    )}
    <p className="text-sm font-medium text-slate-700 dark:text-zinc-300">
      {title}
    </p>
    {subtitle && <p className="text-xs max-w-md leading-relaxed">{subtitle}</p>}
    {action && <div className="mt-2">{action}</div>}
  </div>
);

interface TrendBadgeProps {
  direction: "up" | "down" | "neutral";
  positiveIsGood?: boolean;
  text: string;
  subtext?: string;
}

export const TrendBadge: React.FC<TrendBadgeProps> = ({
  direction,
  positiveIsGood = true,
  text,
  subtext,
}) => {
  const isNeutral = direction === "neutral";
  const isGood = isNeutral
    ? true
    : direction === "up"
    ? positiveIsGood
    : !positiveIsGood;

  return (
    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs min-w-0">
      {isNeutral ? (
        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-zinc-500 shrink-0" />
      ) : (
        <span
          className={`inline-flex items-center justify-center shrink-0 ${
            isGood
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-rose-600 dark:text-rose-400"
          }`}
        >
          {direction === "down" ? (
            <ArrowDownRight className="w-3.5 h-3.5 stroke-[2.25]" />
          ) : (
            <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.25]" />
          )}
        </span>
      )}
      <span
        className={`font-medium tabular-nums ${
          isNeutral
            ? "text-slate-700 dark:text-zinc-300"
            : isGood
            ? "text-emerald-700 dark:text-emerald-300"
            : "text-rose-600 dark:text-rose-300"
        }`}
      >
        {text}
      </span>
      {subtext && (
        <span className="text-slate-400 dark:text-zinc-500">
          {subtext}
        </span>
      )}
    </div>
  );
};

/**
 * Precision Segmented Progress Meter (Orven Design System)
 */
interface SegmentedMeterProps {
  percent: number;
  segments?: number;
  tone?: "auto" | "emerald" | "amber" | "rose" | "sky";
  label?: string;
}

export const SegmentedMeter: React.FC<SegmentedMeterProps> = ({
  percent,
  segments = 24,
  tone = "auto",
  label,
}) => {
  const clamped = Math.max(0, Math.min(100, percent));
  const activeCount =
    percent > 0 ? Math.max(1, Math.round((clamped / 100) * segments)) : 0;

  const resolvedTone =
    tone !== "auto"
      ? tone
      : percent >= 100
      ? "rose"
      : percent >= 80
      ? "amber"
      : "emerald";

  const getSegmentColor = (idx: number) => {
    if (idx >= activeCount) return "bg-slate-200/80 dark:bg-white/[0.065]";
    if (resolvedTone === "emerald") return "bg-emerald-500 dark:bg-emerald-400";
    if (resolvedTone === "amber") return "bg-amber-500 dark:bg-amber-400";
    if (resolvedTone === "rose") return "bg-rose-500 dark:bg-rose-400";
    if (resolvedTone === "sky") return "bg-sky-500 dark:bg-sky-400";
    return "bg-emerald-500 dark:bg-emerald-400";
  };

  const labelToneCls =
    resolvedTone === "rose"
      ? "text-rose-600 dark:text-rose-400"
      : resolvedTone === "amber"
      ? "text-amber-600 dark:text-amber-300"
      : resolvedTone === "sky"
      ? "text-sky-600 dark:text-sky-300"
      : "text-emerald-600 dark:text-emerald-400";

  return (
    <div className="flex items-center gap-2.5">
      <div
        className="flex items-center gap-[0.125rem] flex-1"
        title={`${Math.round(percent)}%`}
      >
        {Array.from({ length: segments }).map((_, idx) => (
          <div
            key={idx}
            className={`h-2 flex-1 min-w-[0.125rem] max-w-[0.25rem] rounded-[0.09375rem] transition-colors ${getSegmentColor(
              idx
            )}`}
          />
        ))}
      </div>
      {label && (
        <span
          className={`shrink-0 whitespace-nowrap tabular-nums text-[0.6875rem] font-semibold leading-none ${labelToneCls}`}
        >
          {label}
        </span>
      )}
    </div>
  );
};

/**
 * Borderless Trust-Layer Formula Badge (`fx 50 * 2 = $100.00`)
 */
export const FormulaBadge: React.FC<{
  expression: string;
  result?: string;
}> = ({ expression, result }) => (
  <span className="inline-flex items-center gap-1.5 max-w-full px-2 py-0.5 rounded-md bg-emerald-500/[0.09] text-xs tabular-nums">
    <span className="text-emerald-600/75 dark:text-emerald-400/75 italic font-serif shrink-0">
      fx
    </span>
    {expression && (
      <span
        className="text-emerald-700 dark:text-emerald-300 truncate"
        title={expression}
      >
        {expression}
      </span>
    )}
    {result && (
      <>
        {expression && <span className="text-zinc-500">=</span>}
        <span className="text-slate-900 dark:text-white font-semibold tabular-nums">
          {result}
        </span>
      </>
    )}
  </span>
);

/**
 * Orven Recessed Form Subpanel (Preserves crisp tonal lift for inputs nested inside cards & modals)
 */
export const OrvenSubpanel: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = "" }) => (
  <div className={`orven-subpanel rounded-xl p-3.5 ${className}`}>
    {children}
  </div>
);

/**
 * Orven Multi-Segment Donut Ring Chart + Dotted-Leader Legend
 */
export interface OrvenDonutSegment {
  name: string;
  amount: number;
  count: number;
  pct: number;
  color: string;
}

interface OrvenDonutRingProps {
  total: number;
  centerLabel: string;
  items: OrvenDonutSegment[];
  formatValue: (val: number, compact?: boolean) => string;
  emptyText?: string;
}

export const OrvenDonutRing: React.FC<OrvenDonutRingProps> = ({
  total,
  centerLabel,
  items,
  formatValue,
  emptyText = "No billed items in window",
}) => {
  const [hoveredName, setHoveredName] = useState<string | null>(null);
  const activeItem = items.find((i) => i.name === hoveredName) || null;

  return (
    <div className="space-y-3">
      <div className="my-1 flex flex-col items-center justify-center">
        <div className="relative w-40 h-40 flex items-center justify-center">
          <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
            <circle
              cx={60}
              cy={60}
              r={46}
              fill="transparent"
              className="stroke-slate-200 dark:stroke-white/[0.05]"
              strokeWidth={12}
            />
            {(() => {
              let cumulative = 0;
              const circumference = 2 * Math.PI * 46;
              return items.map((item) => {
                const frac = total > 0 ? item.amount / total : 0;
                const gap = items.length > 1 ? 2.5 : 0;
                const dash = Math.max(0, frac * circumference - gap);
                const offset = -cumulative * circumference;
                cumulative += frac;
                const isHovered = hoveredName === item.name;
                return (
                  <circle
                    key={item.name}
                    cx={60}
                    cy={60}
                    r={46}
                    fill="transparent"
                    stroke={item.color}
                    strokeWidth={isHovered ? 14.5 : 12}
                    strokeLinecap={items.length > 1 ? "butt" : "round"}
                    strokeDasharray={`${dash} ${circumference}`}
                    strokeDashoffset={offset}
                    onMouseEnter={() => setHoveredName(item.name)}
                    onMouseLeave={() => setHoveredName(null)}
                    className="cursor-pointer orven-donut-arc"
                    opacity={hoveredName && !isHovered ? 0.45 : 1}
                  >
                    <title>
                      {item.name}: {formatValue(item.amount)} ({item.pct}%)
                    </title>
                  </circle>
                );
              });
            })()}
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-5 pointer-events-none">
            <span
              className="text-sm font-bold tabular-nums text-slate-900 dark:text-white max-w-full truncate"
              title={formatValue(activeItem ? activeItem.amount : total)}
            >
              {formatValue(activeItem ? activeItem.amount : total, true)}
            </span>
            <span className="text-[0.6875rem] text-slate-500 dark:text-zinc-400 mt-0.5 max-w-full truncate">
              {activeItem
                ? `${activeItem.name} (${activeItem.pct}%)`
                : centerLabel}
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-1 text-xs max-h-48 overflow-y-auto pr-1 orven-donut-legend">
        {items.length === 0 ? (
          <div className="text-center text-slate-400 dark:text-zinc-500 py-5">
            {emptyText}
          </div>
        ) : (
          items.map((item) => {
            const isHovered = hoveredName === item.name;
            return (
              <div
                key={item.name}
                onMouseEnter={() => setHoveredName(item.name)}
                onMouseLeave={() => setHoveredName(null)}
                className={`flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 px-2 py-1 rounded-lg transition-colors cursor-default ${
                  isHovered
                    ? "bg-slate-100 dark:bg-white/[0.045]"
                    : "hover:bg-slate-50 dark:hover:bg-white/[0.025]"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span
                    className="font-medium text-slate-700 dark:text-zinc-200 truncate"
                    title={item.name}
                  >
                    {item.name}
                  </span>
                  <span className="text-xs text-slate-400 dark:text-zinc-500 shrink-0 tabular-nums">
                    {item.count}x
                  </span>
                </div>
                <div className="orven-donut-leader flex-1 min-w-[0.75rem] border-b border-dotted border-slate-200 dark:border-white/[0.07] mx-1 -translate-y-[0.1875rem]" />
                <span className="tabular-nums whitespace-nowrap shrink-0 text-slate-700 dark:text-zinc-200 font-semibold">
                  {formatValue(item.amount)}{" "}
                  <span className="text-slate-400 dark:text-zinc-500 font-normal">
                    ({item.pct}%)
                  </span>
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

interface StatusPillProps {
  tone: "emerald" | "amber" | "rose" | "sky" | "neutral";
  children: React.ReactNode;
  dot?: boolean;
  wrap?: boolean;
  className?: string;
}

export const StatusPill: React.FC<StatusPillProps> = ({
  tone,
  children,
  dot = false,
  wrap = false,
  className = "",
}) => {
  const styles =
    tone === "emerald"
      ? "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
      : tone === "amber"
      ? "bg-amber-500/10 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300"
      : tone === "rose"
      ? "bg-rose-500/10 text-rose-600 dark:bg-rose-400/10 dark:text-rose-300"
      : tone === "sky"
      ? "bg-sky-500/10 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300"
      : "bg-slate-200/70 dark:bg-white/[0.055] text-slate-600 dark:text-zinc-300";

  const dotColor =
    tone === "emerald"
      ? "bg-emerald-500 dark:bg-emerald-400"
      : tone === "amber"
      ? "bg-amber-500 dark:bg-amber-400"
      : tone === "rose"
      ? "bg-rose-500 dark:bg-rose-400"
      : tone === "sky"
      ? "bg-sky-500 dark:bg-sky-400"
      : "bg-zinc-400";

  return (
    <span
      className={`inline-flex items-center gap-1.5 max-w-full px-2 py-0.5 rounded-md text-[0.6875rem] font-medium ${
        wrap ? "whitespace-normal break-words" : "whitespace-nowrap shrink-0"
      } ${styles} ${className}`}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColor}`} />}
      {children}
    </span>
  );
};

export const KpiCardHeader: React.FC<{
  title: string;
  tooltip?: string;
}> = ({ title, tooltip }) => (
  <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500 dark:text-zinc-400 min-w-0">
    <span className="truncate" title={title}>
      {title}
    </span>
    {tooltip && (
      <OrvenTooltip content={tooltip}>
        <button
          type="button"
          aria-label={tooltip}
          className="shrink-0 p-0.5 -m-0.5 rounded text-slate-400 dark:text-zinc-500 hover:text-slate-700 dark:hover:text-zinc-300 cursor-help transition-colors"
        >
          <Info className="w-3.5 h-3.5" />
        </button>
      </OrvenTooltip>
    )}
  </div>
);

/**
 * ============================================================================
 * Orven Interactive Trajectory Bar Chart (Zero-Warning Native SVG)
 * ============================================================================
 */
export interface OrvenBarChartBucket {
  key: string;
  label: string;
  fullLabel: string;
  primaryValue: number;
  taskCount?: number;
  isHighlight?: boolean;
  onClick?: () => void;
}

interface OrvenTrajectoryChartProps {
  buckets: OrvenBarChartBucket[];
  maxVal: number;
  primaryLabel: string;
  formatValue: (val: number) => string;
  formatAxisLabel: (val: number) => string;
}

function useRootFontScale(): number {
  const getScale = () => {
    if (typeof window === "undefined") return 1;
    const fs = parseFloat(getComputedStyle(document.documentElement).fontSize);
    return Number.isFinite(fs) && fs > 0 ? fs / 16 : 1;
  };
  const [scale, setScale] = useState<number>(getScale);
  useEffect(() => {
    const update = () => setScale(getScale());
    update();
    const mo = new MutationObserver(update);
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["style", "class"],
    });
    return () => mo.disconnect();
  }, []);
  return scale;
}

export const OrvenTrajectoryChart: React.FC<OrvenTrajectoryChartProps> = ({
  buckets,
  maxVal,
  primaryLabel,
  formatValue,
  formatAxisLabel,
}) => {
  const rootScale = useRootFontScale();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [viewportW, setViewportW] = useState<number>(580);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const measure = () => {
      if (el.clientWidth > 0) setViewportW(el.clientWidth);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const count = Math.max(1, buckets.length);
  const yAxisW = Math.round(52 * rootScale);
  const MIN_SLOT_W = Math.round(50 * rootScale);
  const chartH = Math.round(224 * rootScale);
  const baselineY = Math.round(186 * rootScale);
  const plotH = Math.round(144 * rootScale);
  const padX = Math.round(8 * rootScale);

  const contentW = Math.max(viewportW, count * MIN_SLOT_W + padX * 2);
  const isScrollable = contentW > viewportW + 2;
  const plotW = contentW - padX * 2;
  const slotW = plotW / count;
  const safeMax = maxVal > 0 ? maxVal : 100;

  // Auto-scroll to the latest (rightmost) bills whenever the dataset changes
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const raf = requestAnimationFrame(() => {
      el.scrollLeft = el.scrollWidth;
    });
    return () => cancelAnimationFrame(raf);
  }, [buckets.length, contentW]);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    if (!el || !isScrollable) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      const prev = el.scrollLeft;
      el.scrollLeft += e.deltaY;
      if (el.scrollLeft !== prev) {
        e.preventDefault();
      }
    }
  };

  const activeIdx =
    hoveredIdx !== null
      ? hoveredIdx
      : buckets.findIndex((b) => b.isHighlight && b.primaryValue > 0);
  const activeBucket = activeIdx >= 0 ? buckets[activeIdx] : null;

  return (
    <div className="space-y-2.5">
      <div className="min-h-[1.85rem] px-3 py-1.5 rounded-lg bg-slate-100/80 dark:bg-white/[0.025] flex flex-wrap items-center justify-between gap-2 text-xs">
        {activeBucket ? (
          <>
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  hoveredIdx !== null ? "bg-sky-400" : "bg-emerald-400"
                }`}
              />
              <span className="font-semibold text-slate-800 dark:text-zinc-200 truncate">
                {activeBucket.fullLabel}
              </span>
              {activeBucket.isHighlight && activeBucket.primaryValue > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[0.625rem] font-medium">
                  Peak bill
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3 tabular-nums">
              {isScrollable && (
                <span className="text-xs text-slate-400 dark:text-zinc-500 hidden sm:inline">
                  Scroll horizontally ({buckets.length} bills)
                </span>
              )}
              {activeBucket.taskCount !== undefined && (
                <span className="text-slate-500 dark:text-zinc-400">
                  {activeBucket.taskCount}{" "}
                  {activeBucket.taskCount === 1 ? "task" : "tasks"}
                </span>
              )}
              <span className="text-slate-500 dark:text-zinc-400">
                {primaryLabel}:{" "}
                <strong className="text-slate-900 dark:text-white">
                  {formatValue(activeBucket.primaryValue)}
                </strong>
              </span>
            </div>
          </>
        ) : (
          <span className="text-slate-400 dark:text-zinc-500">
            Hover any bar to inspect bill revenue. Click a bar to open that bill.
          </span>
        )}
      </div>

      {/* Fixed Y-Axis + Horizontally Scrollable Bars Viewport */}
      <div className="flex items-start w-full pt-1">
        {/* Sticky Left Y-Axis */}
        <svg
          width={yAxisW}
          height={chartH}
          viewBox={`0 0 ${yAxisW} ${chartH}`}
          className="shrink-0 select-none"
          aria-hidden="true"
        >
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const y = baselineY - t * plotH;
            return (
              <text
                key={t}
                x={yAxisW - 6 * rootScale}
                y={y + 3.5 * rootScale}
                textAnchor="end"
                className="fill-slate-400 dark:fill-zinc-500 text-[0.625rem] tabular-nums"
              >
                {formatAxisLabel(safeMax * t)}
              </text>
            );
          })}
        </svg>

        {/* Scrollable Plot Area */}
        <div
          ref={scrollRef}
          onWheel={handleWheel}
          className="flex-1 min-w-0 overflow-x-auto pb-1.5"
        >
          <svg
            width={contentW}
            height={chartH}
            viewBox={`0 0 ${contentW} ${chartH}`}
            className="block select-none"
          >
            <defs>
              <linearGradient id="orvenEmeraldBar" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#34d399" />
                <stop offset="100%" stopColor="#10b981" />
              </linearGradient>
              <linearGradient
                id="orvenEmeraldMutedBar"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor="rgba(52, 211, 153, 0.48)" />
                <stop offset="100%" stopColor="rgba(16, 185, 129, 0.22)" />
              </linearGradient>
            </defs>

            {[0, 0.25, 0.5, 0.75, 1].map((t) => {
              const y = baselineY - t * plotH;
              return (
                <line
                  key={t}
                  x1={padX}
                  y1={y}
                  x2={contentW - padX}
                  y2={y}
                  className={
                    t === 0
                      ? "stroke-slate-300 dark:stroke-white/[0.1]"
                      : "stroke-slate-200/70 dark:stroke-white/[0.04]"
                  }
                  strokeDasharray={t === 0 ? undefined : "3 3"}
                />
              );
            })}

            {buckets.map((b, idx) => {
              const centerX = padX + idx * slotW + slotW / 2;
              const isHovered = hoveredIdx === idx;
              const hasPri = b.primaryValue > 0;
              const barW = Math.min(28 * rootScale, Math.max(14 * rootScale, slotW * 0.48));
              const priH = hasPri
                ? Math.max(6 * rootScale, (b.primaryValue / safeMax) * plotH)
                : 0;
              const priY = baselineY - priH;
              const priX = centerX - barW / 2;

              return (
                <g
                  key={b.key}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onClick={b.onClick}
                  className="cursor-pointer"
                >
                  <rect
                    x={padX + idx * slotW + 2 * rootScale}
                    y={16 * rootScale}
                    width={Math.max(4 * rootScale, slotW - 4 * rootScale)}
                    height={baselineY - 12 * rootScale}
                    rx={6 * rootScale}
                    className={`transition-opacity ${
                      isHovered
                        ? "fill-slate-400/10 dark:fill-white/[0.04]"
                        : "fill-transparent"
                    }`}
                  />

                  {!hasPri && (
                    <rect
                      x={centerX - Math.min(8 * rootScale, barW / 2)}
                      y={baselineY - 1.5 * rootScale}
                      width={Math.min(16 * rootScale, barW)}
                      height={1.5 * rootScale}
                      rx={0.75 * rootScale}
                      className="fill-slate-300/60 dark:fill-white/[0.08]"
                    />
                  )}

                  {hasPri && (
                    <rect
                      x={priX}
                      y={priY}
                      width={barW}
                      height={priH}
                      rx={Math.min(5 * rootScale, barW / 2)}
                      className="orven-chart-bar"
                      fill={
                        b.isHighlight || isHovered
                          ? "url(#orvenEmeraldBar)"
                          : "url(#orvenEmeraldMutedBar)"
                      }
                    />
                  )}

                  {hasPri && (b.isHighlight || isHovered) && (
                    <g className="pointer-events-none">
                      {(() => {
                        const valStr = formatValue(b.primaryValue);
                        const pillW = Math.max(
                          54 * rootScale,
                          (valStr.length * 6.1 + 14) * rootScale
                        );
                        const pillH = Math.round(18 * rootScale);
                        const clampedCenterX = Math.max(
                          padX + pillW / 2 + 2 * rootScale,
                          Math.min(contentW - padX - pillW / 2 - 2 * rootScale, centerX)
                        );
                        const pillY = Math.max(4 * rootScale, priY - 23 * rootScale);
                        return (
                          <>
                            <rect
                              x={clampedCenterX - pillW / 2}
                              y={pillY}
                              width={pillW}
                              height={pillH}
                              rx={5 * rootScale}
                              className="fill-slate-900 dark:fill-[#1e222b]"
                            />
                            <text
                              x={clampedCenterX}
                              y={pillY + 12.5 * rootScale}
                              textAnchor="middle"
                              className="fill-white text-[0.625rem] font-semibold tabular-nums"
                            >
                              {valStr}
                            </text>
                          </>
                        );
                      })()}
                    </g>
                  )}

                  <text
                    x={centerX}
                    y={Math.round(206 * rootScale)}
                    textAnchor="middle"
                    className={`text-[0.625rem] tabular-nums transition-colors ${
                      isHovered || (b.isHighlight && hasPri)
                        ? "fill-slate-900 dark:fill-white font-semibold"
                        : "fill-slate-400 dark:fill-zinc-500"
                    }`}
                  >
                    {b.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    </div>
  );
};

/**
 * ============================================================================
 * Viewport & Frame-Aware Portal Popover Engine
 * ============================================================================
 */
export interface FloatingPortalPopoverProps {
  open: boolean;
  anchorRef: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  align?: "left" | "right";
  matchAnchorWidth?: boolean;
  preferredMaxHeight?: number;
  className?: string;
  role?: string;
  ariaLabel?: string;
  children: React.ReactNode;
}

export const FloatingPortalPopover: React.FC<FloatingPortalPopoverProps> = ({
  open,
  anchorRef,
  onClose,
  align = "left",
  matchAnchorWidth = false,
  preferredMaxHeight = 280,
  className = "",
  role,
  ariaLabel,
  children,
}) => {
  const rootScale = useRootFontScale();
  const scaledPreferredMaxHeight = Math.round(preferredMaxHeight * rootScale);
  const popupRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    minWidth: number;
    maxHeight: number;
    openUpward: boolean;
    ready: boolean;
  }>({
    top: 0,
    left: 0,
    minWidth: 0,
    maxHeight: scaledPreferredMaxHeight,
    openUpward: false,
    ready: false,
  });

  useLayoutEffect(() => {
    if (!open) return;

    const updatePosition = () => {
      const anchor = anchorRef.current;
      const popup = popupRef.current;
      if (!anchor) return;

      const rect = anchor.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const margin = 10;
      const gap = 6;

      const frameEl = anchor.closest("main");
      const frameRect = frameEl
        ? frameEl.getBoundingClientRect()
        : { top: 0, bottom: vh, left: 0, right: vw };

      const boundTop = Math.max(margin, frameRect.top + 6);
      const boundBottom = Math.min(vh - margin, frameRect.bottom - 6);
      const boundLeft = Math.max(margin, frameRect.left + 6);
      const boundRight = Math.min(vw - margin, frameRect.right - 6);

      const spaceBelow = boundBottom - (rect.bottom + gap);
      const spaceAbove = rect.top - gap - boundTop;

      const measuredHeight = popup ? popup.scrollHeight : scaledPreferredMaxHeight;
      const targetHeight = Math.min(
        scaledPreferredMaxHeight,
        measuredHeight || scaledPreferredMaxHeight
      );

      const openUpward = spaceBelow < targetHeight && spaceAbove > spaceBelow;
      const availableVertical = Math.max(
        130,
        openUpward ? spaceAbove : spaceBelow
      );
      const maxHeight = Math.min(scaledPreferredMaxHeight, availableVertical);

      const popupWidth = popup
        ? Math.max(popup.offsetWidth, matchAnchorWidth ? rect.width : 0)
        : rect.width;

      let left = align === "right" ? rect.right - popupWidth : rect.left;
      if (left + popupWidth > boundRight) {
        left = boundRight - popupWidth;
      }
      if (left < boundLeft) {
        left = boundLeft;
      }

      if (openUpward) {
        setCoords({
          top: undefined,
          bottom: Math.max(margin, vh - rect.top + gap),
          left,
          minWidth: matchAnchorWidth ? rect.width : 0,
          maxHeight,
          openUpward: true,
          ready: true,
        });
      } else {
        setCoords({
          top: Math.min(vh - margin - 60, rect.bottom + gap),
          bottom: undefined,
          left,
          minWidth: matchAnchorWidth ? rect.width : 0,
          maxHeight,
          openUpward: false,
          ready: true,
        });
      }
    };

    updatePosition();
    const rafId = requestAnimationFrame(updatePosition);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, align, matchAnchorWidth, scaledPreferredMaxHeight, anchorRef]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        anchorRef.current?.contains(target) ||
        popupRef.current?.contains(target)
      ) {
        return;
      }
      onClose();
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        onClose();
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc, true);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc, true);
    };
  }, [open, onClose, anchorRef]);

  if (typeof document === "undefined") return null;

  const slideOffset = coords.openUpward ? 5 : -5;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          ref={popupRef}
          role={role}
          aria-label={ariaLabel}
          initial={{ opacity: 0, y: slideOffset, scale: 0.975 }}
          animate={{
            opacity: coords.ready ? 1 : 0,
            y: 0,
            scale: 1,
          }}
          exit={{ opacity: 0, y: slideOffset, scale: 0.975 }}
          transition={ORVEN_FAST}
          style={{
            position: "fixed",
            top: coords.top !== undefined ? `${coords.top}px` : undefined,
            bottom:
              coords.bottom !== undefined ? `${coords.bottom}px` : undefined,
            left: `${coords.left}px`,
            minWidth: coords.minWidth > 0 ? `${coords.minWidth}px` : undefined,
            maxHeight: `${coords.maxHeight}px`,
            transformOrigin: coords.openUpward
              ? align === "right"
                ? "bottom right"
                : "bottom left"
              : align === "right"
              ? "top right"
              : "top left",
          }}
          className={`z-[9999] ${className}`}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

/**
 * ============================================================================
 * Orven Custom Dropdown Select
 * ============================================================================
 */
export interface OrvenSelectOption {
  value: string;
  label: string;
  sublabel?: string;
  dotColor?: string;
}

interface OrvenSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: OrvenSelectOption[];
  placeholder?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
  buttonClassName?: string;
  disabled?: boolean;
  ariaLabel?: string;
  align?: "left" | "right";
}

export const OrvenSelect: React.FC<OrvenSelectProps> = ({
  value,
  onChange,
  options,
  placeholder = "Select...",
  size = "lg",
  className = "",
  buttonClassName = "",
  disabled = false,
  ariaLabel,
  align = "left",
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const selectedOption = options.find((o) => o.value === value);

  const sizeCls =
    size === "sm"
      ? "h-8 px-2.5 text-xs rounded-lg"
      : size === "md"
      ? "h-9 px-3 text-xs rounded-xl"
      : "fl-input px-3 rounded-xl";

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={`w-full orven-input ${sizeCls} inline-flex items-center justify-between gap-2 text-left font-medium cursor-pointer select-none disabled:opacity-50 disabled:cursor-not-allowed ${
          open ? "orven-input-active" : ""
        } ${buttonClassName}`}
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          {selectedOption?.dotColor && (
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: selectedOption.dotColor }}
            />
          )}
          <span
            className={`truncate ${
              selectedOption
                ? "text-slate-900 dark:text-[#f1f3f7]"
                : "text-slate-400 dark:text-zinc-500"
            }`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 text-slate-400 dark:text-zinc-500 transition-transform duration-150 ${
            open ? "rotate-180 text-emerald-600 dark:text-emerald-400" : ""
          }`}
        />
      </button>

      <FloatingPortalPopover
        open={open}
        anchorRef={containerRef}
        onClose={() => setOpen(false)}
        align={align}
        matchAnchorWidth={true}
        preferredMaxHeight={260}
        role="listbox"
        className="w-max max-w-[min(22rem,calc(100vw-1.5rem))] overflow-y-auto rounded-xl p-1 orven-card shadow-2xl border border-slate-200/90 dark:border-white/[0.1] backdrop-blur-xl"
      >
        {options.map((opt) => {
          const isSelected = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              role="option"
              aria-selected={isSelected}
              onClick={() => {
                onChange(opt.value);
                setOpen(false);
              }}
              className={`w-full px-2.5 py-1.5 rounded-lg text-xs text-left flex items-center justify-between gap-2.5 cursor-pointer transition-colors ${
                isSelected
                  ? "bg-emerald-500/15 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300 font-semibold"
                  : "text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-white"
              }`}
            >
              <span className="flex items-center gap-2 min-w-0 truncate">
                {opt.dotColor && (
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: opt.dotColor }}
                  />
                )}
                <span className="truncate">{opt.label}</span>
                {opt.sublabel && (
                  <span className="text-[0.6875rem] text-slate-400 dark:text-zinc-500 truncate">
                    {opt.sublabel}
                  </span>
                )}
              </span>
              {isSelected && (
                <Check className="w-3.5 h-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              )}
            </button>
          );
        })}
      </FloatingPortalPopover>
    </div>
  );
};

/**
 * ============================================================================
 * Orven Modal Dialog Shell (Standard Dialog Architecture)
 * ============================================================================
 */
interface OrvenDialogProps {
  open: boolean;
  onClose: () => void;
  closeOnEscape?: boolean;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  headerBadge?: React.ReactNode;
  footerLeft?: React.ReactNode;
  footerRight?: React.ReactNode;
  maxWidthClass?: string;
  children: React.ReactNode;
}

export const OrvenDialog: React.FC<OrvenDialogProps> = ({
  open,
  onClose,
  closeOnEscape = true,
  title,
  subtitle,
  icon,
  headerBadge,
  footerLeft,
  footerRight,
  maxWidthClass = "max-w-2xl",
  children,
}) => {
  useEffect(() => {
    if (!open || !closeOnEscape) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, closeOnEscape, onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15, ease: "easeOut" }}
          className="fixed inset-0 z-[9990] flex items-center justify-center p-2.5 sm:p-5 bg-slate-900/55 dark:bg-black/80 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: 10, scale: 0.978 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.985 }}
            transition={ORVEN_MEDIUM}
            className={`w-full ${maxWidthClass} max-h-[92dvh] flex flex-col overflow-hidden rounded-2xl bg-white dark:bg-[#0f1117] border border-slate-200/90 dark:border-white/[0.09] shadow-[0_28px_72px_-16px_rgba(0,0,0,0.8)] orven-card`}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-200/75 dark:border-white/[0.065] shrink-0">
              <div className="flex items-start gap-3 min-w-0">
                {icon && (
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                    {icon}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-[0.9375rem] font-semibold tracking-tight text-slate-900 dark:text-white break-words">
                      {title}
                    </h3>
                    {headerBadge}
                  </div>
                  {subtitle && (
                    <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                      {subtitle}
                    </p>
                  )}
                </div>
              </div>

              <IconActionButton
                size="sm"
                onClick={onClose}
                tooltip="Close dialog"
                shortcut="Esc"
                aria-label="Close dialog"
              >
                <X className="w-4 h-4" />
              </IconActionButton>
            </div>

            {/* Scrollable Body */}
            <div className="overflow-y-auto px-4 sm:px-5 py-3.5 sm:py-4 flex-1 min-h-0">
              {children}
            </div>

            {/* Sticky Recessed Footer */}
            {(footerLeft || footerRight) && (
              <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 px-4 sm:px-5 py-3 sm:py-3.5 border-t border-slate-200/75 dark:border-white/[0.065] bg-slate-50/80 dark:bg-black/25 shrink-0">
                <div className="min-w-0 flex flex-wrap items-center gap-2">
                  {footerLeft}
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0 ml-auto">
                  {footerRight}
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

/**
 * ============================================================================
 * Orven Confirmation Modal
 * ============================================================================
 */
interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "pearl" | "emerald";
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "danger",
  onConfirm,
  onCancel,
}) => {
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        onCancel();
      }
    };
    document.addEventListener("keydown", handler, true);
    return () => document.removeEventListener("keydown", handler, true);
  }, [open, onCancel]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14, ease: "easeOut" }}
          className="fixed inset-0 z-[9996] flex items-center justify-center p-4 bg-slate-900/55 dark:bg-black/80 backdrop-blur-sm"
          onClick={onCancel}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: 10, scale: 0.975 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.985 }}
            transition={ORVEN_MEDIUM}
            className="w-full max-w-md rounded-2xl orven-card p-5 space-y-4 shadow-[0_28px_72px_-16px_rgba(0,0,0,0.8)] border border-slate-200/90 dark:border-white/[0.1]"
          >
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  tone === "danger"
                    ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                    : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                }`}
              >
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  {title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-zinc-400 mt-1 leading-relaxed">
                  {description}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200/70 dark:border-white/[0.06]">
              <ActionButton variant="glass" size="md" onClick={onCancel}>
                {cancelLabel}
              </ActionButton>
              <ActionButton
                variant={
                  tone === "danger"
                    ? "danger"
                    : tone === "emerald"
                    ? "emerald"
                    : "pearl"
                }
                size="md"
                onClick={() => {
                  onConfirm();
                }}
              >
                {confirmLabel}
              </ActionButton>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

/**
 * ============================================================================
 * Orven Custom Calendar Date Picker
 * ============================================================================
 */
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const DAY_HEADERS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function parseDateParts(value: string): {
  year: number;
  month: number;
  day: number;
} {
  const now = new Date();
  if (!value) {
    return {
      year: now.getFullYear(),
      month: now.getMonth(),
      day: now.getDate(),
    };
  }
  const [datePart] = value.split("T");
  const [yStr, mStr, dStr] = (datePart || "").split("-");
  return {
    year: Number(yStr) || now.getFullYear(),
    month: (Number(mStr) || now.getMonth() + 1) - 1,
    day: Number(dStr) || now.getDate(),
  };
}

function formatTriggerDate(value: string): string {
  if (!value) return "Select date...";
  const { year, month, day } = parseDateParts(value);
  return new Date(year, month, day).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export const OrvenDatePicker: React.FC<{
  value: string;
  onChange: (newDateIso: string) => void;
  size?: "sm" | "md" | "lg";
  className?: string;
  align?: "left" | "right";
  ariaLabel?: string;
  placeholder?: string;
}> = ({
  value,
  onChange,
  size = "md",
  className = "",
  align = "left",
  ariaLabel,
  placeholder,
}) => {
  const [open, setOpen] = useState(false);
  const [calMode, setCalMode] = useState<"days" | "months" | "years">("days");
  const containerRef = useRef<HTMLDivElement>(null);

  const parsed = parseDateParts(value);
  const [viewYear, setViewYear] = useState(parsed.year);
  const [viewMonth, setViewMonth] = useState(parsed.month);
  const [yearRangeStart, setYearRangeStart] = useState(
    Math.floor(parsed.year / 12) * 12
  );
  const [yearJumpText, setYearJumpText] = useState(String(parsed.year));

  useEffect(() => {
    const p = parseDateParts(value);
    setViewYear(p.year);
    setViewMonth(p.month);
    setYearRangeStart(Math.floor(p.year / 12) * 12);
    setYearJumpText(String(p.year));
  }, [value]);

  useEffect(() => {
    if (!open) setCalMode("days");
  }, [open]);

  const emitDate = (y: number, m: number, d: number) => {
    onChange(`${y}-${pad2(m + 1)}-${pad2(d)}`);
  };

  const handlePrevNav = () => {
    if (calMode === "years") {
      setYearRangeStart((s) => s - 12);
      return;
    }
    if (calMode === "months") {
      setViewYear((y) => y - 1);
      return;
    }
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextNav = () => {
    if (calMode === "years") {
      setYearRangeStart((s) => s + 12);
      return;
    }
    if (calMode === "months") {
      setViewYear((y) => y + 1);
      return;
    }
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const applyTypedYear = (raw: string) => {
    const num = Number(raw.trim());
    if (Number.isInteger(num) && num >= 1900 && num <= 2199) {
      setViewYear(num);
      setYearRangeStart(Math.floor(num / 12) * 12);
      setCalMode("days");
    }
  };

  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

  const cells: {
    year: number;
    month: number;
    day: number;
    isCurrentMonth: boolean;
  }[] = [];

  for (let i = firstDayOfWeek - 1; i >= 0; i--) {
    const pm = viewMonth === 0 ? 11 : viewMonth - 1;
    const py = viewMonth === 0 ? viewYear - 1 : viewYear;
    cells.push({
      year: py,
      month: pm,
      day: daysInPrevMonth - i,
      isCurrentMonth: false,
    });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({
      year: viewYear,
      month: viewMonth,
      day: d,
      isCurrentMonth: true,
    });
  }
  const remaining = 42 - cells.length;
  for (let d = 1; d <= remaining; d++) {
    const nm = viewMonth === 11 ? 0 : viewMonth + 1;
    const ny = viewMonth === 11 ? viewYear + 1 : viewYear;
    cells.push({
      year: ny,
      month: nm,
      day: d,
      isCurrentMonth: false,
    });
  }

  const now = new Date();
  const todayY = now.getFullYear();
  const todayM = now.getMonth();
  const todayD = now.getDate();

  const sizeCls =
    size === "sm"
      ? "h-8 px-2.5 text-xs rounded-lg"
      : size === "md"
      ? "h-9 px-3 text-xs rounded-xl"
      : "fl-input px-3 rounded-xl";

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full orven-input ${sizeCls} inline-flex items-center justify-between gap-2 text-left font-medium tabular-nums cursor-pointer select-none ${
          open ? "orven-input-active" : ""
        }`}
      >
        <span
          className={`truncate ${
            value
              ? "text-slate-900 dark:text-[#f1f3f7]"
              : "text-slate-400 dark:text-zinc-500"
          }`}
        >
          {value ? formatTriggerDate(value) : placeholder || "Select date..."}
        </span>
        <Calendar
          className={`w-3.5 h-3.5 shrink-0 transition-colors ${
            open
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-slate-400 dark:text-zinc-500"
          }`}
        />
      </button>

      <FloatingPortalPopover
        open={open}
        anchorRef={containerRef}
        onClose={() => setOpen(false)}
        align={align}
        matchAnchorWidth={false}
        preferredMaxHeight={380}
        role="dialog"
        ariaLabel="Calendar picker"
        className="w-[min(17.5rem,calc(100vw-1.5rem))] rounded-2xl p-3.5 orven-card shadow-2xl border border-slate-200/90 dark:border-white/[0.1] backdrop-blur-xl select-none overflow-y-auto"
      >
        <div className="flex items-center justify-between gap-1 mb-2.5">
          <div className="flex items-center gap-1 min-w-0">
            <button
              type="button"
              onClick={() =>
                setCalMode((m) => (m === "months" ? "days" : "months"))
              }
              className={`px-1.5 py-1 rounded-lg text-xs font-semibold tracking-tight inline-flex items-center gap-1 cursor-pointer transition-colors ${
                calMode === "months"
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-white/[0.07]"
              }`}
            >
              <span>{MONTH_NAMES[viewMonth]}</span>
              <ChevronDown className="w-3 h-3 opacity-60" />
            </button>
            <button
              type="button"
              onClick={() => {
                setYearRangeStart(Math.floor(viewYear / 12) * 12);
                setYearJumpText(String(viewYear));
                setCalMode((m) => (m === "years" ? "days" : "years"));
              }}
              className={`px-1.5 py-1 rounded-lg text-xs font-semibold tabular-nums inline-flex items-center gap-1 cursor-pointer transition-colors ${
                calMode === "years"
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-white/[0.07]"
              }`}
            >
              <span>{viewYear}</span>
              <ChevronDown className="w-3 h-3 opacity-60" />
            </button>
          </div>
          <div className="flex items-center gap-1">
            <IconActionButton size="sm" onClick={handlePrevNav} title="Previous">
              <ChevronLeft className="w-3.5 h-3.5" />
            </IconActionButton>
            <IconActionButton size="sm" onClick={handleNextNav} title="Next">
              <ChevronRight className="w-3.5 h-3.5" />
            </IconActionButton>
          </div>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {calMode === "months" && (
            <motion.div
              key="cal-months"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.12, ease: ORVEN_EASE }}
              className="grid grid-cols-3 gap-1.5 py-1"
            >
              {MONTH_SHORT.map((mLabel, idx) => (
                <button
                  key={mLabel}
                  type="button"
                  onClick={() => {
                    setViewMonth(idx);
                    setCalMode("days");
                  }}
                  className={`h-9 rounded-lg text-xs font-medium cursor-pointer transition-all ${
                    idx === viewMonth
                      ? "orven-btn-pearl font-bold"
                      : "text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.07]"
                  }`}
                >
                  {mLabel}
                </button>
              ))}
            </motion.div>
          )}

          {calMode === "years" && (
            <motion.div
              key="cal-years"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.12, ease: ORVEN_EASE }}
              className="space-y-2 py-0.5"
            >
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  inputMode="numeric"
                  value={yearJumpText}
                  onChange={(e) => {
                    const v = e.target.value.replace(/\D/g, "").slice(0, 4);
                    setYearJumpText(v);
                    if (v.length === 4) {
                      const n = Number(v);
                      if (n >= 1900 && n <= 2199) {
                        setViewYear(n);
                        setYearRangeStart(Math.floor(n / 12) * 12);
                      }
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      applyTypedYear(yearJumpText);
                    }
                  }}
                  placeholder="Year"
                  className="orven-input h-8 px-2.5 rounded-lg text-xs tabular-nums flex-1 min-w-0"
                />
                <button
                  type="button"
                  onClick={() => applyTypedYear(yearJumpText)}
                  className="h-8 px-2.5 rounded-lg orven-btn-glass text-xs font-semibold cursor-pointer shrink-0"
                >
                  Go
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {Array.from({ length: 12 }, (_, i) => yearRangeStart + i).map(
                  (yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => {
                        setViewYear(yr);
                        setYearJumpText(String(yr));
                        setCalMode("days");
                      }}
                      className={`h-8 rounded-lg text-xs tabular-nums font-medium cursor-pointer transition-all ${
                        yr === viewYear
                          ? "orven-btn-pearl font-bold"
                          : yr === todayY
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 font-semibold"
                          : "text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.07]"
                      }`}
                    >
                      {yr}
                    </button>
                  )
                )}
              </div>
            </motion.div>
          )}

          {calMode === "days" && (
            <motion.div
              key="cal-days"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.12, ease: ORVEN_EASE }}
            >
              <div className="grid grid-cols-7 gap-0.5 mb-1 text-center">
                {DAY_HEADERS.map((d) => (
                  <span
                    key={d}
                    className="text-xs font-medium text-slate-500 dark:text-zinc-400 py-1"
                  >
                    {d}
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-0.5">
                {cells.map((cell, idx) => {
                  const isSelected =
                    Boolean(value) &&
                    cell.year === parsed.year &&
                    cell.month === parsed.month &&
                    cell.day === parsed.day;
                  const isToday =
                    cell.year === todayY &&
                    cell.month === todayM &&
                    cell.day === todayD;

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setViewYear(cell.year);
                        setViewMonth(cell.month);
                        emitDate(cell.year, cell.month, cell.day);
                        setOpen(false);
                      }}
                      className={`h-7 w-full rounded-lg text-xs tabular-nums flex items-center justify-center cursor-pointer transition-all ${
                        isSelected
                          ? "orven-btn-pearl font-bold"
                          : isToday
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 font-semibold"
                          : cell.isCurrentMonth
                          ? "text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.07] hover:text-slate-950 dark:hover:text-white"
                          : "text-slate-300 dark:text-zinc-600 hover:bg-slate-100/50 dark:hover:bg-white/[0.04]"
                      }`}
                    >
                      {cell.day}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-3 pt-2.5 border-t border-slate-200/70 dark:border-white/[0.06] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              const n = new Date();
              setViewYear(n.getFullYear());
              setViewMonth(n.getMonth());
              setCalMode("days");
              emitDate(n.getFullYear(), n.getMonth(), n.getDate());
              setOpen(false);
            }}
            className="px-2.5 py-1 rounded-lg text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 cursor-pointer transition-colors"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="px-2.5 py-1 rounded-lg orven-btn-glass text-xs font-semibold cursor-pointer"
          >
            Done
          </button>
        </div>
      </FloatingPortalPopover>
    </div>
  );
};

/**
 * ============================================================================
 * WorkBills Brand Mark
 * ============================================================================
 */
export const WorkBillsLogo: React.FC<{ size?: number; className?: string }> = ({
  size = 32,
  className = "",
}) => {
  const remSize = `${size / 16}rem`;
  return (
    <img
      src="/logo.svg?v=3"
      alt="WorkBills"
      width={size}
      height={size}
      draggable={false}
      className={`select-none shrink-0 object-contain ${className}`}
      style={{ width: remSize, height: remSize }}
    />
  );
};

/**
 * ============================================================================
 * Orven Desktop Context Menu System
 * ============================================================================
 */
export interface OrvenContextMenuItem {
  type?: "item";
  id: string;
  label: string;
  sublabel?: string;
  icon?: React.ReactNode;
  shortcut?: string;
  danger?: boolean;
  disabled?: boolean;
  checked?: boolean;
  children?: OrvenContextMenuEntry[];
  onSelect?: () => void;
}

export interface OrvenContextMenuDivider {
  type: "divider";
  id?: string;
}

export interface OrvenContextMenuHeader {
  type: "header";
  id?: string;
  label: string;
  sublabel?: string;
}

export type OrvenContextMenuEntry =
  | OrvenContextMenuItem
  | OrvenContextMenuDivider
  | OrvenContextMenuHeader;

interface ContextMenuState {
  x: number;
  y: number;
  entries: OrvenContextMenuEntry[];
}

interface OrvenContextMenuContextValue {
  openContextMenu: (
    e: React.MouseEvent | MouseEvent | { clientX: number; clientY: number },
    entries: OrvenContextMenuEntry[]
  ) => void;
  closeContextMenu: () => void;
}

const OrvenContextMenuContext = createContext<OrvenContextMenuContextValue>({
  openContextMenu: () => {},
  closeContextMenu: () => {},
});

export function useContextMenu(): OrvenContextMenuContextValue {
  return useContext(OrvenContextMenuContext);
}

export function setNativeInputValue(
  el: HTMLInputElement | HTMLTextAreaElement,
  nextValue: string
) {
  const proto =
    el.tagName === "TEXTAREA"
      ? window.HTMLTextAreaElement.prototype
      : window.HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
  if (setter) {
    setter.call(el, nextValue);
  } else {
    el.value = nextValue;
  }
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

export const OrvenContextMenuProvider: React.FC<{
  children: React.ReactNode;
}> = ({ children }) => {
  const [menu, setMenu] = useState<ContextMenuState | null>(null);
  const [coords, setCoords] = useState<{
    left: number;
    top: number;
    ready: boolean;
  }>({ left: 0, top: 0, ready: false });
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const [submenuState, setSubmenuState] = useState<{
    parentIdx: number;
    entries: OrvenContextMenuEntry[];
    anchorRect: DOMRect;
  } | null>(null);
  const [submenuCoords, setSubmenuCoords] = useState<{
    left: number;
    top: number;
    ready: boolean;
  }>({ left: 0, top: 0, ready: false });

  const menuRef = useRef<HTMLDivElement>(null);
  const submenuRef = useRef<HTMLDivElement>(null);
  const subCloseTimerRef = useRef<number | null>(null);

  const clearSubCloseTimer = useCallback(() => {
    if (subCloseTimerRef.current !== null) {
      window.clearTimeout(subCloseTimerRef.current);
      subCloseTimerRef.current = null;
    }
  }, []);

  const closeContextMenu = useCallback(() => {
    clearSubCloseTimer();
    setMenu(null);
    setActiveIndex(-1);
    setSubmenuState(null);
  }, [clearSubCloseTimer]);

  const openContextMenu = useCallback(
    (
      e: React.MouseEvent | MouseEvent | { clientX: number; clientY: number },
      entries: OrvenContextMenuEntry[]
    ) => {
      if ("preventDefault" in e && typeof e.preventDefault === "function") {
        e.preventDefault();
      }
      if ("stopPropagation" in e && typeof e.stopPropagation === "function") {
        e.stopPropagation();
      }
      if (!entries.length) {
        setMenu(null);
        setSubmenuState(null);
        return;
      }
      clearSubCloseTimer();
      setCoords({ left: e.clientX, top: e.clientY, ready: false });
      setActiveIndex(-1);
      setSubmenuState(null);
      setMenu({ x: e.clientX, y: e.clientY, entries });
    },
    [clearSubCloseTimer]
  );

  useLayoutEffect(() => {
    if (!menu || !menuRef.current) return;
    const rect = menuRef.current.getBoundingClientRect();
    const pad = 8;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left = menu.x;
    let top = menu.y;
    if (left + rect.width > vw - pad) left = Math.max(pad, menu.x - rect.width);
    if (left < pad) left = pad;
    if (top + rect.height > vh - pad) top = Math.max(pad, menu.y - rect.height);
    if (top < pad) top = pad;
    setCoords({ left, top, ready: true });
  }, [menu]);

  useLayoutEffect(() => {
    if (!submenuState || !submenuRef.current) return;
    const rect = submenuRef.current.getBoundingClientRect();
    const anchor = submenuState.anchorRect;
    const pad = 8;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left = anchor.right + 4;
    if (left + rect.width > vw - pad) {
      left = Math.max(pad, anchor.left - rect.width - 4);
    }
    let top = anchor.top - 6;
    if (top + rect.height > vh - pad) {
      top = Math.max(pad, vh - pad - rect.height);
    }
    if (top < pad) top = pad;
    setSubmenuCoords({ left, top, ready: true });
  }, [submenuState]);

  useEffect(() => {
    if (!menu) return;
    const selectableIndices = menu.entries
      .map((entry, idx) =>
        entry.type !== "divider" && entry.type !== "header" && !entry.disabled
          ? idx
          : -1
      )
      .filter((idx) => idx >= 0);

    const onPointerDown = (ev: MouseEvent) => {
      const targetNode = ev.target as Node;
      if (menuRef.current && menuRef.current.contains(targetNode)) return;
      if (submenuRef.current && submenuRef.current.contains(targetNode)) return;
      closeContextMenu();
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        closeContextMenu();
        return;
      }
      if (ev.key === "ArrowDown") {
        ev.preventDefault();
        if (!selectableIndices.length) return;
        const pos = selectableIndices.indexOf(activeIndex);
        const nextIdx =
          pos < 0 || pos >= selectableIndices.length - 1
            ? selectableIndices[0]
            : selectableIndices[pos + 1];
        setActiveIndex(nextIdx);
      } else if (ev.key === "ArrowUp") {
        ev.preventDefault();
        if (!selectableIndices.length) return;
        const pos = selectableIndices.indexOf(activeIndex);
        const prevIdx =
          pos <= 0
            ? selectableIndices[selectableIndices.length - 1]
            : selectableIndices[pos - 1];
        setActiveIndex(prevIdx);
      } else if (ev.key === "Enter" && activeIndex >= 0) {
        const entry = menu.entries[activeIndex];
        if (
          entry &&
          entry.type !== "divider" &&
          entry.type !== "header" &&
          !entry.disabled &&
          !entry.children?.length &&
          entry.onSelect
        ) {
          ev.preventDefault();
          closeContextMenu();
          entry.onSelect();
        }
      }
    };

    const onDismiss = () => closeContextMenu();
    document.addEventListener("mousedown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("scroll", onDismiss, true);
    window.addEventListener("resize", onDismiss);
    window.addEventListener("blur", onDismiss);

    return () => {
      document.removeEventListener("mousedown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("scroll", onDismiss, true);
      window.removeEventListener("resize", onDismiss);
      window.removeEventListener("blur", onDismiss);
    };
  }, [menu, activeIndex, closeContextMenu]);

  const renderEntryRow = (
    entry: OrvenContextMenuEntry,
    idx: number,
    isSubmenu: boolean
  ) => {
    if (entry.type === "divider") {
      return (
        <div
          key={entry.id || `div-${idx}`}
          className="my-1 h-px bg-slate-200/80 dark:bg-white/[0.07]"
        />
      );
    }
    if (entry.type === "header") {
      return (
        <div
          key={entry.id || `hdr-${idx}`}
          className="px-2.5 py-1.5 mb-0.5 flex items-center justify-between gap-2 text-[0.6875rem] font-semibold text-slate-500 dark:text-zinc-400 border-b border-slate-200/70 dark:border-white/[0.06]"
        >
          <span className="truncate">{entry.label}</span>
          {entry.sublabel && (
            <span className="tabular-nums text-[0.6875rem] text-slate-400 dark:text-zinc-500 shrink-0">
              {entry.sublabel}
            </span>
          )}
        </div>
      );
    }

    const hasSubmenu = Boolean(entry.children && entry.children.length > 0);
    const isFocused = !isSubmenu
      ? activeIndex === idx || submenuState?.parentIdx === idx
      : false;

    return (
      <button
        key={entry.id}
        type="button"
        role="menuitem"
        disabled={entry.disabled}
        onMouseEnter={(ev) => {
          if (entry.disabled) return;
          if (!isSubmenu) {
            clearSubCloseTimer();
            setActiveIndex(idx);
            if (hasSubmenu && entry.children) {
              const rect = ev.currentTarget.getBoundingClientRect();
              setSubmenuCoords({
                left: rect.right + 4,
                top: rect.top - 6,
                ready: false,
              });
              setSubmenuState({
                parentIdx: idx,
                entries: entry.children,
                anchorRect: rect,
              });
            } else {
              setSubmenuState(null);
            }
          }
        }}
        onMouseLeave={() => {
          if (!isSubmenu) {
            setActiveIndex(-1);
            if (hasSubmenu) {
              clearSubCloseTimer();
              subCloseTimerRef.current = window.setTimeout(() => {
                setSubmenuState(null);
              }, 110);
            }
          }
        }}
        onClick={(ev) => {
          if (entry.disabled) return;
          if (hasSubmenu && entry.children) {
            clearSubCloseTimer();
            const rect = ev.currentTarget.getBoundingClientRect();
            setSubmenuCoords({
              left: rect.right + 4,
              top: rect.top - 6,
              ready: false,
            });
            setSubmenuState({
              parentIdx: idx,
              entries: entry.children,
              anchorRect: rect,
            });
            return;
          }
          closeContextMenu();
          entry.onSelect?.();
        }}
        className={`w-full px-2.5 py-1.5 rounded-lg text-xs text-left flex items-center justify-between gap-2.5 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
          entry.danger
            ? isFocused
              ? "bg-rose-500/15 text-rose-600 dark:text-rose-300"
              : "text-rose-600 dark:text-rose-400 hover:bg-rose-500/15"
            : isFocused
            ? "bg-slate-100 dark:bg-white/[0.08] text-slate-900 dark:text-white"
            : "text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.07]"
        }`}
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          <span
            className={`w-3.5 h-3.5 flex items-center justify-center shrink-0 ${
              entry.danger
                ? "text-rose-500 dark:text-rose-400"
                : entry.checked
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-slate-400 dark:text-zinc-400"
            }`}
          >
            {entry.checked ? <Check className="w-3.5 h-3.5" /> : entry.icon}
          </span>
          <span className="truncate font-medium">{entry.label}</span>
        </span>
        {hasSubmenu ? (
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500 shrink-0" />
        ) : entry.shortcut ? (
          <span className="text-[0.6875rem] font-medium text-slate-400 dark:text-zinc-500 shrink-0">
            {entry.shortcut}
          </span>
        ) : entry.sublabel ? (
          <span className="text-[0.625rem] tabular-nums text-slate-400 dark:text-zinc-500 shrink-0">
            {entry.sublabel}
          </span>
        ) : null}
      </button>
    );
  };

  return (
    <OrvenContextMenuContext.Provider
      value={{ openContextMenu, closeContextMenu }}
    >
      {children}
      {typeof document !== "undefined" &&
        createPortal(
          <>
            <AnimatePresence>
              {menu && (
                <motion.div
                  key="orven-ctx-main"
                  ref={menuRef}
                  role="menu"
                  onContextMenu={(e) => e.preventDefault()}
                  initial={{ opacity: 0, scale: 0.96, y: -3 }}
                  animate={{
                    opacity: coords.ready ? 1 : 0,
                    scale: 1,
                    y: 0,
                  }}
                  exit={{ opacity: 0, scale: 0.96, y: -2 }}
                  transition={{ duration: 0.11, ease: ORVEN_EASE }}
                  style={{
                    position: "fixed",
                    left: `${coords.left}px`,
                    top: `${coords.top}px`,
                    transformOrigin: "top left",
                  }}
                  className="z-[9999] min-w-[12.8125rem] max-w-[16.875rem] max-h-[82vh] overflow-y-auto rounded-xl p-1.5 bg-white/95 dark:bg-[#14171e]/95 backdrop-blur-xl border border-slate-200/90 dark:border-white/[0.1] shadow-[0_18px_48px_-12px_rgba(0,0,0,0.45)] select-none"
                >
                  {menu.entries.map((entry, idx) =>
                    renderEntryRow(entry, idx, false)
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {menu && submenuState && (
                <motion.div
                  key="orven-ctx-sub"
                  ref={submenuRef}
                  role="menu"
                  onContextMenu={(e) => e.preventDefault()}
                  onMouseEnter={clearSubCloseTimer}
                  onMouseLeave={() => {
                    clearSubCloseTimer();
                    subCloseTimerRef.current = window.setTimeout(() => {
                      setSubmenuState(null);
                    }, 140);
                  }}
                  initial={{ opacity: 0, scale: 0.96, x: -4 }}
                  animate={{
                    opacity: submenuCoords.ready ? 1 : 0,
                    scale: 1,
                    x: 0,
                  }}
                  exit={{ opacity: 0, scale: 0.96, x: -3 }}
                  transition={{ duration: 0.1, ease: ORVEN_EASE }}
                  style={{
                    position: "fixed",
                    left: `${submenuCoords.left}px`,
                    top: `${submenuCoords.top}px`,
                    transformOrigin: "top left",
                  }}
                  className="z-[10000] min-w-[11.875rem] max-w-[16.25rem] max-h-[75vh] overflow-y-auto rounded-xl p-1.5 bg-white/95 dark:bg-[#14171e]/95 backdrop-blur-xl border border-slate-200/90 dark:border-white/[0.1] shadow-[0_18px_48px_-12px_rgba(0,0,0,0.45)] select-none"
                >
                  {submenuState.entries.map((entry, idx) =>
                    renderEntryRow(entry, idx, true)
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </>,
          document.body
        )}
    </OrvenContextMenuContext.Provider>
  );
};
