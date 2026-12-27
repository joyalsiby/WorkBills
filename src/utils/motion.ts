import type { Transition } from "framer-motion";

/**
 * Shared Orven Motion System — calm, desktop-native curves with zero wobble.
 * Used across views, modals, popovers, collapsible sections, tabs, and toasts.
 */
export const ORVEN_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const ORVEN_FAST: Transition = {
  duration: 0.14,
  ease: ORVEN_EASE,
};

export const ORVEN_MEDIUM: Transition = {
  duration: 0.2,
  ease: ORVEN_EASE,
};

export const ORVEN_COLLAPSE: Transition = {
  height: { duration: 0.22, ease: ORVEN_EASE },
  opacity: { duration: 0.16, ease: "easeOut" },
};

export const ORVEN_SPRING: Transition = {
  type: "spring",
  stiffness: 520,
  damping: 38,
  mass: 0.8,
};

export const ORVEN_SPRING_GENTLE: Transition = {
  type: "spring",
  stiffness: 400,
  damping: 34,
  mass: 0.85,
};
