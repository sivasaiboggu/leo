import type { Variants } from "framer-motion";

/**
 * Motion variants for Leo, one set for the whole product.
 *
 * Personality is Corporate, calm: one ease-out curve for everything
 * (unslop token), three durations (120ms press, 220ms newest message,
 * 300ms entrances and dialogs, 200ms exits). Only opacity and
 * transform move.
 * Reduced motion is handled by MotionConfig in the page, which reads
 * the operating system setting.
 */

export const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

/** A new message fades in as it lands. Only the newest one animates. */
export const messageVariants: Variants = {
  hidden: { opacity: 0, y: 6 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.22, ease: EASE_OUT },
  },
};

/** The welcome screen fades in once when a new chat opens. */
export const welcomeVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.3, ease: EASE_OUT },
  },
  exit: {
    opacity: 0,
    transition: { duration: 0.2, ease: EASE_OUT },
  },
};

/** The chat view fades when a different chat opens. */
export const viewVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.3, ease: EASE_OUT },
  },
  exit: {
    opacity: 0,
    transition: { duration: 0.2, ease: EASE_OUT },
  },
};

/** Three dots while Leo is thinking. Calm and slow: each dot fades in
    turn over 1.2 seconds, never a pulse, never a scale. */
export const dotsContainerVariants: Variants = {
  thinking: { transition: { staggerChildren: 0.2 } },
};

export const dotVariants: Variants = {
  thinking: {
    opacity: [0.25, 1, 0.25],
    transition: { duration: 1.2, repeat: Infinity, ease: "easeInOut" },
  },
};
