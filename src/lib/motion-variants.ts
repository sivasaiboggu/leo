import type { Variants } from "framer-motion";

/**
 * Motion variants for Leo, one set for the whole product.
 *
 * Personality is Corporate, calm: one signature ease-out curve for
 * entrances, a short accelerate curve for exits, three durations
 * (120ms press, 220ms content, 300ms dialogs). Entrances run 30 to
 * 50 percent longer than exits. Only opacity and transform move.
 * Reduced motion is handled by MotionConfig in the page, which reads
 * the operating system setting.
 */

export const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];
export const EASE_EXIT: [number, number, number, number] = [0.3, 0, 1, 1];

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
    transition: { duration: 0.24, ease: EASE_OUT },
  },
  exit: {
    opacity: 0,
    transition: { duration: 0.2, ease: EASE_EXIT },
  },
};

/** The chat view fades when a different chat opens. */
export const viewVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.2, ease: EASE_OUT },
  },
  exit: {
    opacity: 0,
    transition: { duration: 0.2, ease: EASE_EXIT },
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
