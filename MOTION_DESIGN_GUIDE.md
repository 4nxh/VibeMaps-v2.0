# 🎨 Apple HIG-Inspired Motion Design System

Complete guide for implementing iOS-quality animations in your React app using Framer Motion.

---

## 📚 Table of Contents

1. [Spring Physics](#spring-physics)
2. [Pressable Components](#pressable-components)
3. [Gestural Navigation](#gestural-navigation)
4. [Shared Element Transitions](#shared-element-transitions)
5. [Modal Layering](#modal-layering)
6. [Performance Optimization](#performance-optimization)
7. [Usage Examples](#usage-examples)

---

## 🌊 Spring Physics

### Available Spring Presets

```typescript
import {
  gentleSpring,    // Modals, large view transitions
  snappySpring,    // Button presses, toggles
  bouncySpring,    // Playful interactions
  smoothSpring,    // Drag gestures, scroll
  immediateSpring, // Instant feedback
} from './lib/springs';
```

### When to Use Each Spring

| Spring | Use Case | Characteristics |
|--------|----------|-----------------|
| **Gentle** | Modal presentation, page transitions | Smooth, no overshoot, feels weighted |
| **Snappy** | Button taps, toggles, small UI changes | Quick response, minimal overshoot |
| **Bouncy** | Confirmations, success states | Noticeable overshoot, energetic |
| **Smooth** | Swipe gestures, drag interactions | Follows input, no overshoot |
| **Immediate** | Tooltips, instant feedback | Very fast, barely visible spring |

### Creating Custom Springs

```typescript
import { createSpring } from './lib/springs';

const customSpring = createSpring(
  450,  // stiffness: higher = faster
  32,   // damping: higher = less bounce
  0.7   // mass: higher = slower/heavier
);
```

---

## 🔘 Pressable Components

### Basic Button with Press Feedback

```tsx
import { PressableButton } from './components/ui/PressableButton';

<PressableButton
  onPress={() => console.log('Pressed!')}
  className="px-6 py-3 bg-primary text-white rounded-xl"
  haptic={true}  // Optional haptic feedback
  pressScale={0.95}  // Scale down to 95% on press
>
  Tap Me
</PressableButton>
```

### Pressable Card (List Items)

```tsx
import { PressableCard } from './components/ui/PressableButton';

<PressableCard
  onPress={() => navigateToDetail()}
  className="p-4 bg-card rounded-xl border"
>
  <h3>City Name</h3>
  <p>Details...</p>
</PressableCard>
```

### Icon Button (Toolbar)

```tsx
import { PressableIcon } from './components/ui/PressableButton';

<PressableIcon
  onPress={() => toggleMenu()}
  className="p-2"
>
  <MenuIcon size={24} />
</PressableIcon>
```

---

## 👆 Gestural Navigation

### Swipeable Modal (iOS-style)

```tsx
import { SwipeableModal } from './components/ui/SwipeableModal';

const [isOpen, setIsOpen] = useState(false);

<SwipeableModal
  isOpen={isOpen}
  onClose={() => setIsOpen(false)}
  enableSwipeDismiss={true}
  enableBackdropDismiss={true}
>
  <div className="p-6">
    <h2>Modal Content</h2>
    <p>Swipe down to dismiss</p>
  </div>
</SwipeableModal>
```

### Bottom Sheet with Snap Points

```tsx
import { SwipeableSheet } from './components/ui/SwipeableModal';

<SwipeableSheet
  isOpen={isOpen}
  onClose={() => setIsOpen(false)}
  snapPoints={[0.3, 0.6, 0.9]}  // 30%, 60%, 90% of screen
  initialSnap={1}  // Start at 60%
>
  <div className="p-6">
    <h2>Sheet Content</h2>
    <p>Drag to resize</p>
  </div>
</SwipeableSheet>
```

### Features

- ✅ 1:1 finger tracking during drag
- ✅ Velocity-based dismiss decisions
- ✅ Elastic drag constraints
- ✅ Backdrop blur and dimming
- ✅ Drag handle indicator

---

## 🎭 Shared Element Transitions

### Basic Hero Animation

```tsx
import { SharedElement, LayoutGroupWrapper } from './components/ui/SharedElement';

<LayoutGroupWrapper>
  {/* List View */}
  <SharedElement layoutId="city-delhi">
    <img src="delhi.jpg" className="w-20 h-20" />
  </SharedElement>

  {/* Detail View */}
  <SharedElement layoutId="city-delhi">
    <img src="delhi.jpg" className="w-full h-64" />
  </SharedElement>
</LayoutGroupWrapper>
```

### Morphing Text

```tsx
import { SharedElementText } from './components/ui/SharedElement';

<SharedElementText layoutId="city-name" as="h2">
  Delhi
</SharedElementText>
```

### Animated List with Stagger

```tsx
import { AnimatedList, AnimatedListItem } from './components/ui/SharedElement';

<AnimatedList staggerDelay={0.05}>
  {cities.map((city) => (
    <AnimatedListItem key={city.id}>
      <CityCard city={city} />
    </AnimatedListItem>
  ))}
</AnimatedList>
```

### Page Transitions

```tsx
import { PageTransition } from './components/ui/SharedElement';
import { AnimatePresence } from 'framer-motion';

<AnimatePresence mode="wait">
  <PageTransition key={page} direction="forward">
    <YourPageContent />
  </PageTransition>
</AnimatePresence>
```

---

## 🏔️ Modal Layering

### Setup Modal Provider

```tsx
import { ModalProvider } from './components/ui/BackgroundScaler';

// Wrap your app
<ModalProvider>
  <YourApp />
</ModalProvider>
```

### Scalable Background

```tsx
import { ScalableBackground } from './components/ui/BackgroundScaler';

<ScalableBackground>
  <Dashboard />  {/* Scales to 96% when modal opens */}
</ScalableBackground>
```

### Layered Modal

```tsx
import { LayeredModal } from './components/ui/BackgroundScaler';

<LayeredModal
  isOpen={isOpen}
  onClose={() => setIsOpen(false)}
>
  <div className="p-6">
    <h2>Modal Title</h2>
    <p>Background scales back automatically</p>
  </div>
</LayeredModal>
```

### Stacked Card Effect

```tsx
import { StackedView } from './components/ui/BackgroundScaler';

{views.map((view, index) => (
  <StackedView
    key={view.id}
    index={index}
    totalViews={views.length}
  >
    <Card>{view.content}</Card>
  </StackedView>
))}
```

---

## ⚡ Performance Optimization

### GPU Acceleration

```tsx
import { gpuAccelerated } from './lib/performance';

<motion.div style={gpuAccelerated}>
  {/* Content is GPU-accelerated */}
</motion.div>
```

### Reduced Motion Support

```tsx
import { getReducedMotionConfig } from './lib/performance';

<motion.div
  {...getReducedMotionConfig()}
  animate={{ x: 100 }}
>
  {/* Respects user's accessibility preferences */}
</motion.div>
```

### Performance Monitoring

```tsx
import { PerformanceMonitor } from './lib/performance';

const monitor = new PerformanceMonitor();
monitor.start();

// Check FPS
console.log(monitor.getFPS());  // Should be 60+
```

### Batched DOM Operations

```tsx
import { DOMBatcher } from './lib/performance';

const batcher = new DOMBatcher();

// Batch reads
batcher.read(() => {
  const height = element.offsetHeight;
});

// Batch writes
batcher.write(() => {
  element.style.height = '200px';
});
```

### Lazy Loading with Intersection Observer

```tsx
import { createLazyObserver } from './lib/performance';

const observer = createLazyObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      // Load content
    }
  });
});

observer.observe(element);
```

---

## 💡 Usage Examples

### Example 1: City Card with Press and Hero Animation

```tsx
import { PressableCard } from './components/ui/PressableButton';
import { SharedElement } from './components/ui/SharedElement';

const CityCard = ({ city, onClick }) => (
  <PressableCard onPress={onClick} className="p-4">
    <SharedElement layoutId={`city-${city.id}`}>
      <img src={city.image} className="w-full h-40 object-cover rounded-lg" />
    </SharedElement>
    <SharedElementText layoutId={`city-name-${city.id}`} as="h3">
      {city.name}
    </SharedElementText>
  </PressableCard>
);
```

### Example 2: Settings Modal with Background Scaling

```tsx
import { ScalableBackground, LayeredModal } from './components/ui/BackgroundScaler';

const App = () => {
  const [showSettings, setShowSettings] = useState(false);

  return (
    <>
      <ScalableBackground>
        <Dashboard />
      </ScalableBackground>

      <LayeredModal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
      >
        <SettingsPanel />
      </LayeredModal>
    </>
  );
};
```

### Example 3: Swipeable City Detail Sheet

```tsx
import { SwipeableSheet } from './components/ui/SwipeableModal';

const CityDetail = ({ city, isOpen, onClose }) => (
  <SwipeableSheet
    isOpen={isOpen}
    onClose={onClose}
    snapPoints={[0.4, 0.7, 0.95]}
    initialSnap={1}
  >
    <div className="p-6">
      <h2 className="text-3xl font-bold">{city.name}</h2>
      <WeatherCard city={city} />
      <NewsFeed city={city} />
    </div>
  </SwipeableSheet>
);
```

---

## 🎯 Best Practices

### DO ✅

- Use springs for all animations (no linear easing)
- Keep press scale at 0.95 for consistency
- Enable haptic feedback on user actions
- Test on 60Hz and 120Hz displays
- Respect `prefers-reduced-motion`
- Use transform-only animations
- Batch DOM reads/writes
- Implement swipe-to-dismiss on modals

### DON'T ❌

- Use `duration` for interactive animations
- Animate layout properties (width, height, margin)
- Create animations over 500ms
- Ignore accessibility preferences
- Block the main thread
- Use nested setTimeout/setInterval
- Animate during scroll without throttling

---

## 📱 iOS Animation Standards

| Interaction | Duration | Spring | Scale |
|-------------|----------|--------|-------|
| Button Press | ~200ms | Snappy | 0.95 |
| Modal Present | ~300ms | Gentle | 1.0 |
| Swipe Gesture | Follows finger | Smooth | N/A |
| Page Transition | ~350ms | Hero | 0.95 → 1.0 |
| Context Menu | ~150ms | Immediate | 0.98 |

---

## 🔗 Resources

- [Apple HIG - Motion](https://developer.apple.com/design/human-interface-guidelines/motion)
- [Framer Motion Docs](https://www.framer.com/motion/)
- [iOS Spring Parameters](https://developer.apple.com/documentation/uikit/uiview/1622594-animate)

---

## 🚀 Quick Start

1. Import springs: `import { snappySpring } from './lib/springs'`
2. Wrap buttons: `<PressableButton>...</PressableButton>`
3. Add modal provider: `<ModalProvider>...</ModalProvider>`
4. Use shared elements: `<SharedElement layoutId="...">...</SharedElement>`
5. Enable gestures: `<SwipeableModal>...</SwipeableModal>`

**Result:** iOS-quality animations with 60fps+ performance! 🎉
