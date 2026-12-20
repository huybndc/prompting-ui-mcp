"use client";

import { useEffect, useRef, useState, useId, type ComponentType } from "react";
import { visualElementStore } from "motion-dom";
import { LayoutGroup } from "framer-motion";
import { PlaybackRate, type SpecimenProps } from "./primitives";
import { DitheringSpecimen, GodRaysSpecimen, GradientMesh, GrainGradientSpecimen, LiquidMetalSpecimen, SHADER_BATCH2, SHADER_BATCH3, WavesSpecimen } from "./shaders";
import { AnimatedBeam, AnimatedList, FlickeringGrid, Globe, IconCloud, HyperText, Meteors, MorphingText, NeonGradientCard, OrbitingCircles, Particles, RetroGrid, Ripple, ScrollVelocityMarquee, ShineBorder, SparklesText, TextRevealScroll } from "./magic";
import {
  AttentionWiggle,
  CrossfadeSwap,
  DragInertia,
  MagneticButton,
  RubberBand,
  ScrollParallax,
  SharedLayoutMorph,
  SpringTransition,
  StaggeredReveal,
  SvgLineDraw,
  SwipeCardStack,
  TactilePress,
} from "./motion";
import {
  CheckboxDraw,
  CopyMorph,
  ExpandableFab,
  HoldToDelete,
  IconSwapMorph,
  LikeHeartBurst,
  LoadingButtonMorph,
  LongPressConfirm,
  MuteWave,
  RadioBounce,
  RatingStars,
  RippleButton,
  SegmentedControl,
  SplitButton,
  SpringToggle,
  StepperCounter,
} from "./controls";
import {
  AutosaveIndicator,
  CharLimitRing,
  ErrorShake,
  FileDropzone,
  FloatingLabel,
  InlineEdit,
  MultiSelectCombobox,
  OtpInput,
  PasswordStrength,
  RangeSliderTooltip,
  SearchClearMorph,
  TagInput,
} from "./inputs";
import {
  ActionSheet,
  BottomSheet,
  CoachmarkTour,
  CommandPalette,
  ConfirmPopover,
  ContextMenu,
  DropdownMenu,
  HoverCard,
  LightboxZoom,
  ModalDialog,
  Popover,
  SlideOverDrawer,
  ToastNotification,
  Tooltip,
} from "./overlays";
import {
  Accordion,
  BreadcrumbCollapse,
  CollapsibleSidebar,
  DockMagnify,
  HideOnScrollNavbar,
  MorphingMenu,
  PaginationPill,
  ScrollspyToc,
  SlidingTabs,
  StepWizard,
} from "./navigation";
import {
  ConfettiBurst,
  DisabledStateTooltip,
  EmptyState,
  ErrorStateRetry,
  OptimisticUI,
  ProgressBar,
  ProgressRing,
  PullToRefresh,
  ShimmerSkeleton,
  TypewriterStream,
} from "./states";
import { BackToTop, BentoGrid, InnerScroll, LayoutShift, Masonry, PaddingVsGap, ScrollProgress, ScrollSnap, SplitPane, StickyHeader } from "./layout";
import {
  BlurReveal,
  CursorTrail,
  FlipCard,
  Glassmorphism,
  NoiseGrain,
  ReducedMotion,
  ShimmerText,
  SpotlightBorderBeam,
  TiltCard,
} from "./surfaces";
import { AvatarStack, InfiniteMarquee, GroupedBoard, InlineDiff, MindMap, NumberRoll, ReorderList, StatusPulse, SwipeToDelete, TreeView } from "./data";
import { CooldownButton, Debounce, OfflineBanner, StaleWhileRevalidate, ThrottleVsDebounce, UndoToast } from "./system";
import {
  AmbientUnderglowFrame,
  BloomRetractIcons,
  DiagonalSheenCard,
  EdgeFadeCarousel,
  GlowRailTabs,
  IntroCurtain,
  ScrollStoryTimeline,
  SuccessJumpWobble,
} from "./filesmash";

/** Component half of the Specimen Registry. Keys must match `SPECIMENS[].id` in src/data/specimens.ts. */
export const SPECIMEN_COMPONENTS: Record<string, ComponentType<SpecimenProps>> = {
  // motion
  "spring-transition": SpringTransition,
  "staggered-reveal": StaggeredReveal,
  "tactile-press": TactilePress,
  "magnetic-button": MagneticButton,
  "shared-layout-morph": SharedLayoutMorph,
  "drag-inertia": DragInertia,
  "rubber-band": RubberBand,
  "svg-line-draw": SvgLineDraw,
  "swipe-card-stack": SwipeCardStack,
  "crossfade-swap": CrossfadeSwap,
  "attention-wiggle": AttentionWiggle,
  "scroll-parallax": ScrollParallax,
  // controls
  "spring-toggle": SpringToggle,
  "checkbox-draw": CheckboxDraw,
  "radio-bounce": RadioBounce,
  "copy-morph": CopyMorph,
  "hold-to-delete": HoldToDelete,
  "long-press-confirm": LongPressConfirm,
  "ripple-button": RippleButton,
  "loading-button-morph": LoadingButtonMorph,
  "icon-swap-morph": IconSwapMorph,
  "split-button": SplitButton,
  "stepper-counter": StepperCounter,
  "segmented-control": SegmentedControl,
  "rating-stars": RatingStars,
  "like-heart-burst": LikeHeartBurst,
  "mute-wave": MuteWave,
  "expandable-fab": ExpandableFab,
  // inputs
  "floating-label": FloatingLabel,
  "error-shake": ErrorShake,
  "otp-input": OtpInput,
  "tag-input": TagInput,
  "inline-edit": InlineEdit,
  "password-strength": PasswordStrength,
  "char-limit-ring": CharLimitRing,
  "search-clear-morph": SearchClearMorph,
  "multi-select-combobox": MultiSelectCombobox,
  "range-slider-tooltip": RangeSliderTooltip,
  "file-dropzone": FileDropzone,
  "autosave-indicator": AutosaveIndicator,
  // overlays
  "modal-dialog": ModalDialog,
  "bottom-sheet": BottomSheet,
  "slide-over-drawer": SlideOverDrawer,
  popover: Popover,
  tooltip: Tooltip,
  "command-palette": CommandPalette,
  "toast-notification": ToastNotification,
  "dropdown-menu": DropdownMenu,
  "context-menu": ContextMenu,
  "hover-card": HoverCard,
  "confirm-popover": ConfirmPopover,
  "lightbox-zoom": LightboxZoom,
  "coachmark-tour": CoachmarkTour,
  "action-sheet": ActionSheet,
  // navigation
  "sliding-tabs": SlidingTabs,
  accordion: Accordion,
  "breadcrumb-collapse": BreadcrumbCollapse,
  "collapsible-sidebar": CollapsibleSidebar,
  "morphing-menu": MorphingMenu,
  "step-wizard": StepWizard,
  "dock-magnify": DockMagnify,
  "hide-on-scroll-navbar": HideOnScrollNavbar,
  "scrollspy-toc": ScrollspyToc,
  "pagination-pill": PaginationPill,
  // states
  "shimmer-skeleton": ShimmerSkeleton,
  "empty-state": EmptyState,
  "error-state-retry": ErrorStateRetry,
  "disabled-state-tooltip": DisabledStateTooltip,
  "optimistic-ui": OptimisticUI,
  "progress-bar": ProgressBar,
  "progress-ring": ProgressRing,
  "pull-to-refresh": PullToRefresh,
  "typewriter-stream": TypewriterStream,
  "confetti-burst": ConfettiBurst,
  // layout
  "inner-scroll": InnerScroll,
  "sticky-header": StickyHeader,
  "scroll-snap": ScrollSnap,
  "padding-vs-gap": PaddingVsGap,
  "layout-shift": LayoutShift,
  "split-pane": SplitPane,
  "bento-grid": BentoGrid,
  masonry: Masonry,
  "scroll-progress": ScrollProgress,
  "back-to-top": BackToTop,
  // surfaces
  glassmorphism: Glassmorphism,
  "spotlight-border-beam": SpotlightBorderBeam,
  "reduced-motion": ReducedMotion,
  "tilt-card": TiltCard,
  "cursor-trail": CursorTrail,
  "gradient-mesh": GradientMesh,
  "noise-grain": NoiseGrain,
  "grain-gradient": GrainGradientSpecimen,
  dithering: DitheringSpecimen,
  "liquid-metal": LiquidMetalSpecimen,
  "god-rays": GodRaysSpecimen,
  waves: WavesSpecimen,
  "animated-beam": AnimatedBeam,
  "text-reveal-scroll": TextRevealScroll,
  "scroll-velocity-marquee": ScrollVelocityMarquee,
  "animated-list": AnimatedList,
  ...SHADER_BATCH2,
  ...SHADER_BATCH3,
  "icon-cloud": IconCloud,
  globe: Globe,
  "orbiting-circles": OrbitingCircles,
  meteors: Meteors,
  "retro-grid": RetroGrid,
  "flickering-grid": FlickeringGrid,
  "hyper-text": HyperText,
  "sparkles-text": SparklesText,
  "shine-border": ShineBorder,
  "neon-gradient-card": NeonGradientCard,
  ripple: Ripple,
  "morphing-text": MorphingText,
  particles: Particles,
  "flip-card": FlipCard,
  "shimmer-text": ShimmerText,
  "blur-reveal": BlurReveal,
  // data
  "swipe-to-delete": SwipeToDelete,
  "reorder-list": ReorderList,
  "number-roll": NumberRoll,
  "infinite-marquee": InfiniteMarquee,
  "status-pulse": StatusPulse,
  "avatar-stack": AvatarStack,
  "tree-view": TreeView,
  "inline-diff": InlineDiff,
  "mind-map": MindMap,
  "grouped-board": GroupedBoard,
  // system
  debounce: Debounce,
  "throttle-vs-debounce": ThrottleVsDebounce,
  "undo-toast": UndoToast,
  "stale-while-revalidate": StaleWhileRevalidate,
  "cooldown-button": CooldownButton,
  "offline-banner": OfflineBanner,
  // filesmash batch
  "intro-curtain": IntroCurtain,
  "scroll-story-timeline": ScrollStoryTimeline,
  "bloom-retract-icons": BloomRetractIcons,
  "success-jump-wobble": SuccessJumpWobble,
  "diagonal-sheen-card": DiagonalSheenCard,
  "ambient-underglow-frame": AmbientUnderglowFrame,
  "edge-fade-carousel": EdgeFadeCarousel,
  "glow-rail-tabs": GlowRailTabs,
};

export function SpecimenStage({
  id,
  size,
  className = "",
  heightClass,
}: {
  id: string;
  size: SpecimenProps["size"];
  className?: string;
  heightClass?: string;
}) {
  const Comp = SPECIMEN_COMPONENTS[id];
  const groupId = useId();
  const root = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(0);
  const [rate, setRate] = useState(1);
  useEffect(() => {
    const stage = root.current;
    if (!stage || rate === 1) return;
    let frame = 0;
    const sync = () => {
      for (const animation of stage.getAnimations({ subtree: true })) {
        if (animation.playbackRate !== rate) animation.updatePlaybackRate(rate);
      }
      for (const el of stage.querySelectorAll("*")) {
        visualElementStore.get(el)?.values.forEach(value => {
          const animation = value.animation;
          if (animation && "speed" in animation && animation.speed !== rate) animation.speed = rate;
        });
      }
      frame = requestAnimationFrame(sync);
    };
    sync();
    return () => cancelAnimationFrame(frame);
  }, [rate, run]);
  return (<>
    <div ref={root}
      className={`relative isolate overflow-hidden rounded-[12px] bg-[#09090B] text-zinc-100 ring-1 ring-inset ring-white/[0.06] ${
        heightClass ?? (size === "full" ? "h-[300px] sm:h-[320px]" : "h-[230px]")
      } ${className}`}
    >
      {Comp ? (
        <LayoutGroup key={run} id={groupId}>
          <PlaybackRate.Provider value={rate}><Comp size={size} /></PlaybackRate.Provider>
        </LayoutGroup>
      ) : (
        <div className="flex h-full items-center justify-center font-mono text-[11px] text-zinc-500">specimen not found</div>
      )}
    </div>
    {size === "full" && <div className="mt-2 flex items-center gap-2 text-xs">
      <button className="rounded-full border border-hairline px-3 py-1" onClick={() => setRun(n => n + 1)}>Replay</button>
      {[0.5, 1, 2].map(speed => <button key={speed} aria-pressed={rate === speed} className="rounded-full px-2 py-1 aria-pressed:bg-ink aria-pressed:text-canvas" onClick={() => { setRate(speed); setRun(n => n + 1); }}>{speed}×</button>)}
    </div>}
    </>
  );
}
