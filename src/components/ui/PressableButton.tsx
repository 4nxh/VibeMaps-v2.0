/**
 * PressableButton - Apple HIG-inspired button with scale feedback
 * 
 * Features:
 * - Scale down to 0.95 on press (iOS standard)
 * - Spring physics for natural feel
 * - Works with mouse, touch, and keyboard
 * - 60fps performance (transform-only animations)
 */

import React from 'react';
import { motion, MotionProps } from 'framer-motion';
import { snappySpring, PRESS_SCALE } from '../../lib/springs';

interface PressableButtonProps extends Omit<MotionProps, 'whileTap' | 'transition'> {
  className?: string;
  children: React.ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  haptic?: boolean; // Optional haptic feedback
  pressScale?: number; // Custom press scale (default 0.95)
}

export const PressableButton: React.FC<PressableButtonProps> = ({
  children,
  onPress,
  disabled = false,
  haptic = true,
  pressScale = PRESS_SCALE,
  className,
  ...motionProps
}) => {
  const handleTap = () => {
    if (disabled) return;
    
    // Haptic feedback on supported devices
    if (haptic && 'vibrate' in navigator) {
      navigator.vibrate(10); // 10ms haptic pulse
    }
    
    onPress?.();
  };

  return (
    <motion.button
      {...motionProps}
      className={className}
      disabled={disabled}
      onClick={handleTap}
      // Apple-style scale feedback
      whileTap={{
        scale: disabled ? 1 : pressScale,
      }}
      // Snappy spring for immediate feel
      transition={snappySpring}
      // GPU acceleration hint
      style={{
        WebkitTapHighlightColor: 'transparent',
        ...motionProps.style,
      }}
    >
      {children}
    </motion.button>
  );
};

/**
 * PressableCard - Card component with press feedback
 * Use for: List items, selectable cards
 */
interface PressableCardProps extends Omit<MotionProps, 'whileTap' | 'whileHover'> {
  className?: string;
  children: React.ReactNode;
  onPress?: () => void;
  disabled?: boolean;
}

export const PressableCard: React.FC<PressableCardProps> = ({
  children,
  onPress,
  disabled = false,
  className,
  ...motionProps
}) => {
  return (
    <motion.div
      {...motionProps}
      className={className}
      onClick={disabled ? undefined : onPress}
      // Press: Scale down
      whileTap={{
        scale: disabled ? 1 : PRESS_SCALE,
      }}
      // Hover: Slight lift
      whileHover={{
        scale: disabled ? 1 : 1.02,
        y: disabled ? 0 : -2,
      }}
      transition={snappySpring}
      style={{
        cursor: disabled ? 'default' : 'pointer',
        ...motionProps.style,
      }}
    >
      {children}
    </motion.div>
  );
};

/**
 * PressableIcon - Icon button with subtle feedback
 * Use for: Toolbar buttons, navigation icons
 */
interface PressableIconProps {
  children: React.ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  className?: string;
}

export const PressableIcon: React.FC<PressableIconProps> = ({
  children,
  onPress,
  disabled = false,
  className,
}) => {
  return (
    <motion.button
      className={className}
      disabled={disabled}
      onClick={onPress}
      // Subtle scale on press
      whileTap={{
        scale: disabled ? 1 : 0.9,
      }}
      // Very snappy for icon buttons
      transition={{
        type: 'spring',
        stiffness: 500,
        damping: 35,
        mass: 0.3,
      }}
      style={{
        WebkitTapHighlightColor: 'transparent',
      }}
    >
      {children}
    </motion.button>
  );
};
