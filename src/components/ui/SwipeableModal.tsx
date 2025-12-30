/**
 * SwipeableModal - iOS-style modal with swipe-to-dismiss
 * 
 * Features:
 * - 1:1 finger tracking during drag
 * - Velocity-based dismiss decision
 * - Background scaling (layering effect)
 * - Spring physics for natural feel
 * - 60fps performance
 */

import React, { useState } from 'react';
import { motion, AnimatePresence, PanInfo, useMotionValue, useTransform } from 'framer-motion';
import {
  modalVariants,
  backdropVariants,
  smoothSpring,
  swipeDismissConfig,
  BACKGROUND_SCALE,
} from '../../lib/springs';

interface SwipeableModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  enableBackdropDismiss?: boolean;
  enableSwipeDismiss?: boolean;
  className?: string;
}

export const SwipeableModal: React.FC<SwipeableModalProps> = ({
  isOpen,
  onClose,
  children,
  enableBackdropDismiss = true,
  enableSwipeDismiss = true,
  className = '',
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const y = useMotionValue(0);
  
  // Opacity fades as modal is dragged down
  const opacity = useTransform(y, [0, 300], [1, 0]);
  
  const handleDragEnd = (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    setIsDragging(false);
    
    const { offset, velocity } = info;
    
    // Dismiss if:
    // 1. Dragged down more than threshold
    // 2. OR high downward velocity
    const shouldDismiss =
      offset.y > swipeDismissConfig.threshold ||
      velocity.y > swipeDismissConfig.velocity;
    
    if (shouldDismiss) {
      onClose();
    } else {
      // Spring back to original position
      y.set(0);
    }
  };

  return (
    <AnimatePresence mode="wait">
      {isOpen && (
        <>
          {/* Backdrop with blur */}
          <motion.div
            variants={backdropVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            className="fixed inset-0 bg-black/60 backdrop-blur-md z-50"
            onClick={enableBackdropDismiss ? onClose : undefined}
            style={{
              // Force GPU acceleration
              willChange: 'opacity',
            }}
          />

          {/* Modal Sheet */}
          <motion.div
            className={`fixed inset-x-0 bottom-0 z-50 ${className}`}
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            drag={enableSwipeDismiss ? 'y' : false}
            dragConstraints={{ top: 0, bottom: 600 }}
            dragElastic={{
              top: 0,
              bottom: 0.3, // Elastic when dragging down
            }}
            onDragStart={() => setIsDragging(true)}
            onDragEnd={handleDragEnd}
            style={{
              y,
              opacity: isDragging ? opacity : 1,
              // Performance optimization
              willChange: 'transform',
              touchAction: 'none', // Prevent scrolling while dragging
            }}
          >
            {/* Drag Handle */}
            {enableSwipeDismiss && (
              <div className="flex justify-center pt-3 pb-2">
                <div className="w-10 h-1 rounded-full bg-gray-400/50" />
              </div>
            )}

            {/* Content */}
            <div className="bg-card rounded-t-3xl overflow-hidden">
              {children}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

/**
 * SwipeableSheet - Bottom sheet with swipe gestures
 * Similar to iOS Notes or Maps bottom sheet
 */
interface SwipeableSheetProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  snapPoints?: number[]; // Snap positions as % of screen height
  initialSnap?: number; // Index of initial snap point
}

export const SwipeableSheet: React.FC<SwipeableSheetProps> = ({
  isOpen,
  onClose,
  children,
  snapPoints = [0.3, 0.6, 0.9], // 30%, 60%, 90% of screen
  initialSnap = 1,
}) => {
  const [currentSnap, setCurrentSnap] = useState(initialSnap);
  const y = useMotionValue(0);

  const handleDragEnd = (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const { offset, velocity } = info;
    
    // Calculate nearest snap point
    const screenHeight = window.innerHeight;
    const currentPosition = (screenHeight - offset.y) / screenHeight;
    
    // Find closest snap point
    let nearestSnap = 0;
    let minDistance = Infinity;
    
    snapPoints.forEach((point, index) => {
      const distance = Math.abs(point - currentPosition);
      if (distance < minDistance) {
        minDistance = distance;
        nearestSnap = index;
      }
    });
    
    // Consider velocity for quicker snaps
    if (velocity.y < -500) {
      nearestSnap = Math.min(nearestSnap + 1, snapPoints.length - 1);
    } else if (velocity.y > 500) {
      nearestSnap = Math.max(nearestSnap - 1, 0);
    }
    
    setCurrentSnap(nearestSnap);
    
    // Dismiss if dragged to bottom
    if (nearestSnap === 0 && offset.y > 100) {
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            className="fixed inset-0 bg-black/40 z-40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          <motion.div
            className="fixed inset-x-0 bottom-0 z-50 bg-card rounded-t-3xl shadow-2xl"
            initial={{ y: '100%' }}
            animate={{
              y: `${(1 - snapPoints[currentSnap]) * 100}%`,
            }}
            exit={{ y: '100%' }}
            transition={smoothSpring}
            drag="y"
            dragConstraints={{ top: 0, bottom: window.innerHeight }}
            dragElastic={0.2}
            onDragEnd={handleDragEnd}
            style={{
              y,
              height: '95vh',
              willChange: 'transform',
            }}
          >
            {/* Drag indicator */}
            <div className="flex justify-center pt-3 pb-2">
              <div className="w-12 h-1.5 rounded-full bg-gray-400/50" />
            </div>

            {/* Sheet content */}
            <div className="overflow-y-auto h-full pb-safe">
              {children}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
