/**
 * BackgroundScaler - Modal layering effect
 * 
 * Features:
 * - Background content scales back when modal appears
 * - Creates depth perception
 * - Matches iOS modal presentation
 * - Smooth spring physics
 */

import React, { createContext, useContext, useState } from 'react';
import { motion } from 'framer-motion';
import { backgroundScaleVariants, BACKGROUND_SCALE } from '../../lib/springs';

interface ModalContextType {
  isModalOpen: boolean;
  openModal: () => void;
  closeModal: () => void;
}

const ModalContext = createContext<ModalContextType>({
  isModalOpen: false,
  openModal: () => {},
  closeModal: () => {},
});

/**
 * ModalProvider - Manages modal state and background scaling
 */
export const ModalProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const openModal = () => setIsModalOpen(true);
  const closeModal = () => setIsModalOpen(false);

  return (
    <ModalContext.Provider value={{ isModalOpen, openModal, closeModal }}>
      {children}
    </ModalContext.Provider>
  );
};

/**
 * useModal - Hook to control modal state
 */
export const useModal = () => {
  const context = useContext(ModalContext);
  if (!context) {
    throw new Error('useModal must be used within ModalProvider');
  }
  return context;
};

/**
 * ScalableBackground - Content that scales when modal appears
 * 
 * Usage:
 * <ScalableBackground>
 *   <YourMainContent />
 * </ScalableBackground>
 */
interface ScalableBackgroundProps {
  children: React.ReactNode;
  className?: string;
  scaleAmount?: number;
}

export const ScalableBackground: React.FC<ScalableBackgroundProps> = ({
  children,
  className,
  scaleAmount = BACKGROUND_SCALE,
}) => {
  const { isModalOpen } = useModal();

  return (
    <motion.div
      className={className}
      animate={{
        scale: isModalOpen ? scaleAmount : 1,
        borderRadius: isModalOpen ? 16 : 0,
      }}
      variants={backgroundScaleVariants}
      style={{
        transformOrigin: 'center center',
        // Performance optimization
        willChange: 'transform',
        // Prevent pointer events when scaled
        pointerEvents: isModalOpen ? 'none' : 'auto',
      }}
    >
      {children}
    </motion.div>
  );
};

/**
 * LayeredModal - Modal with automatic background scaling
 * 
 * Usage:
 * <LayeredModal isOpen={isOpen} onClose={onClose}>
 *   <ModalContent />
 * </LayeredModal>
 */
interface LayeredModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
}

export const LayeredModal: React.FC<LayeredModalProps> = ({
  isOpen,
  onClose,
  children,
  className,
}) => {
  const { openModal, closeModal } = useModal();

  React.useEffect(() => {
    if (isOpen) {
      openModal();
    } else {
      closeModal();
    }
  }, [isOpen, openModal, closeModal]);

  if (!isOpen) return null;

  return (
    <motion.div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${className}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      {/* Backdrop */}
      <motion.div
        className="absolute inset-0 bg-black/40 backdrop-blur-md"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      />

      {/* Modal content */}
      <motion.div
        className="relative bg-card rounded-3xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto"
        initial={{
          scale: 0.9,
          y: 50,
          opacity: 0,
        }}
        animate={{
          scale: 1,
          y: 0,
          opacity: 1,
        }}
        exit={{
          scale: 0.9,
          y: 50,
          opacity: 0,
        }}
        transition={{
          type: 'spring',
          stiffness: 300,
          damping: 30,
          mass: 0.8,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </motion.div>
    </motion.div>
  );
};

/**
 * StackedView - Creates stacked card effect
 * Each view layers on top with slight offset
 */
interface StackedViewProps {
  children: React.ReactNode;
  index: number;
  totalViews: number;
  className?: string;
}

export const StackedView: React.FC<StackedViewProps> = ({
  children,
  index,
  totalViews,
  className,
}) => {
  // Calculate scale and offset based on position in stack
  const scale = 1 - (totalViews - index - 1) * 0.03;
  const yOffset = (totalViews - index - 1) * -8;

  return (
    <motion.div
      className={className}
      initial={false}
      animate={{
        scale,
        y: yOffset,
      }}
      transition={{
        type: 'spring',
        stiffness: 350,
        damping: 30,
        mass: 0.7,
      }}
      style={{
        position: index === totalViews - 1 ? 'relative' : 'absolute',
        width: '100%',
        zIndex: index,
        pointerEvents: index === totalViews - 1 ? 'auto' : 'none',
      }}
    >
      {children}
    </motion.div>
  );
};
