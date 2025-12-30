/**
 * SharedElement - Hero/Morphing animations between views
 * 
 * Features:
 * - Smooth morphing from list item to detail view
 * - Shared element transitions (iOS-style)
 * - Layout animations with spring physics
 * - Optimized for 60fps
 */

import React from 'react';
import { motion, LayoutGroup } from 'framer-motion';
import { heroTransition, layoutTransition } from '../../lib/springs';

interface SharedElementProps {
  children: React.ReactNode;
  layoutId: string;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * SharedElement wrapper - Use for elements that morph between views
 * 
 * Example:
 * <SharedElement layoutId="city-card-delhi">
 *   <CityCard />
 * </SharedElement>
 */
export const SharedElement: React.FC<SharedElementProps> = ({
  children,
  layoutId,
  className,
  style,
}) => {
  return (
    <motion.div
      layoutId={layoutId}
      className={className}
      style={style}
      transition={heroTransition}
      // Performance optimization
      layout="position"
    >
      {children}
    </motion.div>
  );
};

/**
 * SharedElementImage - Optimized for image morphing
 */
interface SharedElementImageProps {
  src: string;
  alt: string;
  layoutId: string;
  className?: string;
}

export const SharedElementImage: React.FC<SharedElementImageProps> = ({
  src,
  alt,
  layoutId,
  className,
}) => {
  return (
    <motion.img
      layoutId={layoutId}
      src={src}
      alt={alt}
      className={className}
      transition={heroTransition}
      // Prevent layout shift
      layout="position"
      style={{
        // GPU acceleration
        willChange: 'transform',
      }}
    />
  );
};

/**
 * SharedElementText - Text that morphs smoothly
 */
interface SharedElementTextProps {
  children: React.ReactNode;
  layoutId: string;
  className?: string;
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span';
}

export const SharedElementText: React.FC<SharedElementTextProps> = ({
  children,
  layoutId,
  className,
  as: Component = 'p',
}) => {
  const MotionComponent = motion[Component];
  
  return (
    <MotionComponent
      layoutId={layoutId}
      className={className}
      transition={heroTransition}
      layout="position"
    >
      {children}
    </MotionComponent>
  );
};

/**
 * AnimatedList - List with staggered animations
 * iOS-style list appearance
 */
interface AnimatedListProps {
  children: React.ReactNode;
  className?: string;
  staggerDelay?: number;
}

export const AnimatedList: React.FC<AnimatedListProps> = ({
  children,
  className,
  staggerDelay = 0.05,
}) => {
  return (
    <motion.div
      className={className}
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: staggerDelay,
          },
        },
      }}
    >
      {children}
    </motion.div>
  );
};

/**
 * AnimatedListItem - Individual list item with entrance animation
 */
interface AnimatedListItemProps {
  children: React.ReactNode;
  className?: string;
  index?: number;
}

export const AnimatedListItem: React.FC<AnimatedListItemProps> = ({
  children,
  className,
}) => {
  return (
    <motion.div
      className={className}
      variants={{
        hidden: {
          opacity: 0,
          y: 20,
          scale: 0.95,
        },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: layoutTransition,
        },
      }}
    >
      {children}
    </motion.div>
  );
};

/**
 * CityCardTransition - Specialized component for city card morphing
 * From: Small card in list
 * To: Large card in detail view
 */
interface CityCardTransitionProps {
  cityId: string;
  isExpanded: boolean;
  children: React.ReactNode;
  className?: string;
}

export const CityCardTransition: React.FC<CityCardTransitionProps> = ({
  cityId,
  isExpanded,
  children,
  className,
}) => {
  return (
    <motion.div
      layoutId={`city-card-${cityId}`}
      className={className}
      initial={false}
      animate={{
        borderRadius: isExpanded ? 24 : 12,
      }}
      transition={heroTransition}
      layout
    >
      {children}
    </motion.div>
  );
};

/**
 * PageTransition - Full-screen page transitions
 * iOS-style push/pop animations
 */
interface PageTransitionProps {
  children: React.ReactNode;
  direction?: 'forward' | 'backward';
}

export const PageTransition: React.FC<PageTransitionProps> = ({
  children,
  direction = 'forward',
}) => {
  const variants = {
    enter: {
      x: direction === 'forward' ? '100%' : '-20%',
      opacity: direction === 'forward' ? 1 : 0.5,
      scale: direction === 'forward' ? 1 : 0.95,
    },
    center: {
      x: 0,
      opacity: 1,
      scale: 1,
    },
    exit: {
      x: direction === 'forward' ? '-20%' : '100%',
      opacity: direction === 'forward' ? 0.5 : 1,
      scale: direction === 'forward' ? 0.95 : 1,
    },
  };

  return (
    <motion.div
      variants={variants}
      initial="enter"
      animate="center"
      exit="exit"
      transition={heroTransition}
      style={{
        position: 'absolute',
        width: '100%',
        height: '100%',
      }}
    >
      {children}
    </motion.div>
  );
};

/**
 * LayoutGroupWrapper - Wrap sections that have shared elements
 */
export const LayoutGroupWrapper: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  return <LayoutGroup>{children}</LayoutGroup>;
};
