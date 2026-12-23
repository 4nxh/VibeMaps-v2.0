/**
 * Performance Optimization Utilities
 * 
 * Ensures 60fps/120fps animations by:
 * - Using transform-only animations
 * - GPU acceleration
 * - Reducing layout recalculations
 * - Optimizing render cycles
 */

import { MotionStyle } from 'framer-motion';

/**
 * GPU-accelerated style preset
 * Forces browser to use GPU for transformations
 */
export const gpuAccelerated: MotionStyle = {
  transform: 'translateZ(0)',
  willChange: 'transform',
  backfaceVisibility: 'hidden',
  perspective: 1000,
};

/**
 * Transform-only animation properties
 * Only animates properties that don't trigger layout
 */
export const transformOnlyProps = [
  'x',
  'y',
  'scale',
  'scaleX',
  'scaleY',
  'rotate',
  'rotateX',
  'rotateY',
  'rotateZ',
  'skew',
  'skewX',
  'skewY',
  'opacity',
];

/**
 * Debounce function for expensive operations
 */
export function debounce<T extends (...args: never[]) => unknown>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

/**
 * Throttle function for scroll/resize events
 */
export function throttle<T extends (...args: never[]) => unknown>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean;
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

/**
 * Request Animation Frame wrapper
 * Ensures animations run at display refresh rate
 */
export const raf = (callback: FrameRequestCallback): number => {
  return requestAnimationFrame(callback);
};

/**
 * Cancel Animation Frame wrapper
 */
export const cancelRaf = (id: number): void => {
  cancelAnimationFrame(id);
};

/**
 * Passive event listener options
 * Improves scroll performance
 */
export const passiveEventOptions: AddEventListenerOptions = {
  passive: true,
  capture: false,
};

/**
 * Check if device prefers reduced motion
 */
export const prefersReducedMotion = (): boolean => {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

/**
 * Get reduced motion config
 * Returns simplified animations if user prefers reduced motion
 */
export const getReducedMotionConfig = () => {
  if (prefersReducedMotion()) {
    return {
      transition: { duration: 0.01 },
      initial: false,
      animate: { opacity: 1 },
    };
  }
  return {};
};

/**
 * Optimize image loading
 */
export const optimizeImage = (src: string, width?: number): string => {
  // Add query params for image optimization services
  if (!src) return '';
  
  const url = new URL(src, window.location.origin);
  if (width) {
    url.searchParams.set('w', width.toString());
    url.searchParams.set('q', '80'); // Quality
    url.searchParams.set('fm', 'webp'); // Format
  }
  return url.toString();
};

/**
 * Intersection Observer for lazy loading
 */
export const createLazyObserver = (
  callback: IntersectionObserverCallback,
  options?: IntersectionObserverInit
): IntersectionObserver => {
  const defaultOptions: IntersectionObserverInit = {
    root: null,
    rootMargin: '50px',
    threshold: 0.1,
    ...options,
  };

  return new IntersectionObserver(callback, defaultOptions);
};

/**
 * Performance monitoring
 */
export class PerformanceMonitor {
  private frameCount = 0;
  private lastTime = performance.now();
  private fps = 60;

  start() {
    this.measure();
  }

  private measure = () => {
    this.frameCount++;
    const currentTime = performance.now();
    const elapsed = currentTime - this.lastTime;

    if (elapsed >= 1000) {
      this.fps = Math.round((this.frameCount * 1000) / elapsed);
      this.frameCount = 0;
      this.lastTime = currentTime;
      
      // Log warning if FPS drops below 50
      if (this.fps < 50) {
        console.warn(`Low FPS detected: ${this.fps}`);
      }
    }

    raf(this.measure);
  };

  getFPS(): number {
    return this.fps;
  }
}

/**
 * Batch DOM reads and writes
 * Prevents layout thrashing
 */
export class DOMBatcher {
  private reads: Array<() => void> = [];
  private writes: Array<() => void> = [];
  private scheduled = false;

  read(fn: () => void) {
    this.reads.push(fn);
    this.schedule();
  }

  write(fn: () => void) {
    this.writes.push(fn);
    this.schedule();
  }

  private schedule() {
    if (this.scheduled) return;
    this.scheduled = true;

    raf(() => {
      // Execute all reads first
      this.reads.forEach((fn) => fn());
      this.reads = [];

      // Then execute all writes
      this.writes.forEach((fn) => fn());
      this.writes = [];

      this.scheduled = false;
    });
  }
}

/**
 * Memoize expensive calculations
 */
export function memoize<T extends (...args: never[]) => unknown>(fn: T): T {
  const cache = new Map();
  
  return ((...args: Parameters<T>) => {
    const key = JSON.stringify(args);
    if (cache.has(key)) {
      return cache.get(key);
    }
    const result = fn(...args);
    cache.set(key, result);
    return result;
  }) as T;
}

/**
 * Virtual scrolling helper
 * Only renders visible items
 */
export const calculateVisibleRange = (
  scrollTop: number,
  containerHeight: number,
  itemHeight: number,
  totalItems: number,
  overscan: number = 3
): { start: number; end: number } => {
  const start = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
  const visibleCount = Math.ceil(containerHeight / itemHeight);
  const end = Math.min(totalItems, start + visibleCount + overscan * 2);

  return { start, end };
};

/**
 * Detect if device supports 120Hz display
 */
export const supportsHighRefreshRate = (): boolean => {
  if (typeof window === 'undefined') return false;
  
  // Check for 120Hz support (experimental)
  const screen = window.screen as Screen & { refreshRate?: number };
  if (screen.refreshRate) {
    return screen.refreshRate >= 90;
  }
  
  return false;
};

/**
 * Adaptive spring config based on device capabilities
 */
export const getAdaptiveSpring = () => {
  const highRefresh = supportsHighRefreshRate();
  
  return {
    type: 'spring' as const,
    stiffness: highRefresh ? 450 : 400,
    damping: highRefresh ? 35 : 30,
    mass: 0.5,
  };
};
