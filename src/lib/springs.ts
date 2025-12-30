/**
 * Apple HIG-inspired Spring Physics Configuration
 * 
 * These spring configurations match iOS animation characteristics:
 * - Gentle: Slow, smooth animations for large UI changes
 * - Snappy: Quick, responsive animations for small UI changes
 * - Bouncy: Playful animations with overshoot
 * - Smooth: Balanced animations without overshoot
 */

import { Transition } from 'framer-motion';

// === Apple-Style Spring Presets ===

/**
 * Gentle Spring (iOS Modal presentation)
 * Use for: Modals, sheets, large view transitions
 * Characteristics: Smooth, no overshoot, feels heavy
 */
export const gentleSpring: Transition = {
  type: 'spring',
  stiffness: 300,
  damping: 30,
  mass: 0.8,
};

/**
 * Snappy Spring (iOS button feedback)
 * Use for: Button presses, toggles, small UI changes
 * Characteristics: Quick response, minimal overshoot
 */
export const snappySpring: Transition = {
  type: 'spring',
  stiffness: 400,
  damping: 30,
  mass: 0.5,
};

/**
 * Bouncy Spring (iOS icon animations)
 * Use for: Playful interactions, confirmations
 * Characteristics: Noticeable overshoot, energetic
 */
export const bouncySpring: Transition = {
  type: 'spring',
  stiffness: 500,
  damping: 25,
  mass: 0.6,
};

/**
 * Smooth Spring (iOS scroll/swipe tracking)
 * Use for: Drag gestures, scroll animations
 * Characteristics: Follows input, no overshoot
 */
export const smoothSpring: Transition = {
  type: 'spring',
  stiffness: 350,
  damping: 35,
  mass: 0.7,
};

/**
 * Immediate Spring (iOS haptic timing)
 * Use for: Instant feedback, tooltips
 * Characteristics: Very fast, minimal overshoot
 */
export const immediateSpring: Transition = {
  type: 'spring',
  stiffness: 600,
  damping: 40,
  mass: 0.3,
};

// === Gestural Tracking Config ===

/**
 * Drag Spring (1:1 finger tracking)
 * Use for: Swipe-to-dismiss, drag-to-refresh
 * Characteristics: Follows finger exactly, no lag
 */
export const dragSpring: Transition = {
  type: 'spring',
  stiffness: 700,
  damping: 50,
  mass: 0.2,
};

// === Scale Animation Presets ===

/**
 * Press Scale (Button press feedback)
 * iOS buttons scale to 0.95 on press
 */
export const PRESS_SCALE = 0.95;

/**
 * Background Scale (Modal layering)
 * Background content scales to 0.96 when modal appears
 */
export const BACKGROUND_SCALE = 0.96;

/**
 * Card Hover Scale (Subtle interaction)
 * Cards grow slightly on hover
 */
export const HOVER_SCALE = 1.02;

// === Shared Element Timing ===

/**
 * Hero Transition (Shared element morphing)
 * Use for: List item to detail view
 */
export const heroTransition: Transition = {
  type: 'spring',
  stiffness: 350,
  damping: 32,
  mass: 0.8,
};

// === Performance Optimizations ===

/**
 * Layout Transition (Prevents layout shift jank)
 * Use with layoutId for shared elements
 */
export const layoutTransition: Transition = {
  type: 'spring',
  stiffness: 400,
  damping: 35,
  mass: 0.6,
};

/**
 * Transform-Only Animation (60fps guaranteed)
 * Only animates transform properties (scale, x, y, rotate)
 * No layout recalculation needed
 */
export const transformOnly = {
  ...snappySpring,
  // Ensure GPU acceleration
  layout: false,
};

// === Gesture Configurations ===

/**
 * Swipe Dismiss Config
 * Thresholds and velocities for swipe-to-dismiss
 */
export const swipeDismissConfig = {
  // Minimum drag distance to trigger dismiss (in pixels)
  threshold: 150,
  // Minimum velocity to trigger dismiss (in px/s)
  velocity: 500,
  // Drag constraint (how far can be dragged)
  dragConstraint: {
    top: 0,
    bottom: 600,
  },
  // Spring to use when releasing
  spring: smoothSpring,
};

// === Modal Animation Variants ===

/**
 * Modal Variants (iOS-style sheet presentation)
 */
export const modalVariants = {
  hidden: {
    y: '100%',
    scale: 0.95,
    opacity: 0,
  },
  visible: {
    y: 0,
    scale: 1,
    opacity: 1,
    transition: gentleSpring,
  },
  exit: {
    y: '100%',
    opacity: 0,
    transition: smoothSpring,
  },
};

/**
 * Backdrop Variants (Background dimming)
 */
export const backdropVariants = {
  hidden: {
    opacity: 0,
  },
  visible: {
    opacity: 1,
    transition: {
      duration: 0.3,
      ease: 'easeOut',
    },
  },
};

/**
 * Background Scale Variants (Layering effect)
 */
export const backgroundScaleVariants = {
  normal: {
    scale: 1,
    transition: gentleSpring,
  },
  scaled: {
    scale: BACKGROUND_SCALE,
    transition: gentleSpring,
  },
};

// === Utility Functions ===

/**
 * Create custom spring with fine-tuned parameters
 */
export const createSpring = (
  stiffness: number,
  damping: number,
  mass: number = 1
): Transition => ({
  type: 'spring',
  stiffness,
  damping,
  mass,
});

/**
 * Calculate spring duration based on distance
 * Useful for adaptive animations
 */
export const adaptiveSpring = (distance: number): Transition => {
  // Longer distances need more damping
  const damping = Math.min(30 + distance / 50, 40);
  return {
    type: 'spring',
    stiffness: 350,
    damping,
    mass: 0.7,
  };
};
