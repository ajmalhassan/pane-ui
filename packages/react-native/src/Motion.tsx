import {
  Children,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Animated, Easing, type ViewProps } from "react-native";
import { useTheme } from "./Theme.js";

export type TransitionPreset = "turnstile" | "slide" | "continuum" | "fade";
export interface TransitionProps extends ViewProps {
  show: boolean;
  appear?: boolean;
  /** Keep the hidden, inert subtree mounted between transitions. */
  retainSpace?: boolean;
  preset?: TransitionPreset;
  duration?: number;
  delay?: number;
  onEntered?: () => void;
  onExited?: () => void;
}

export function usePresence(
  {
    show,
    appear = false,
    duration = 260,
    delay = 0,
    onEntered,
    onExited,
  }: TransitionProps,
  easing = show ? enter : exit,
) {
  const { reduceMotion } = useTheme();
  const [mounted, setMounted] = useState(show);
  const [progress] = useState(
    () => new Animated.Value(show && !appear ? 1 : 0),
  );
  const settled = useRef(show && !appear);
  const running = useRef(false);
  // A layout handoff can clear the delay prop during an entrance.
  // Sample it only when starting a run so that change cannot restart motion.
  const options = useRef({ onEntered, onExited, delay });
  useLayoutEffect(() => {
    options.current = { onEntered, onExited, delay };
  });
  useLayoutEffect(() => {
    if (!running.current && settled.current === show) return;
    running.current = true;
    if (show) setMounted(true);
    const target = show ? 1 : 0;
    function finish() {
      running.current = false;
      settled.current = show;
      setMounted(show);
      if (show) options.current.onEntered?.();
      else options.current.onExited?.();
    }
    if (reduceMotion || duration <= 0 || !Number.isFinite(duration)) {
      progress.setValue(target);
      finish();
      return;
    }
    let current = true;
    const wait = options.current.delay;
    const animation = Animated.timing(progress, {
      toValue: target,
      duration,
      delay: show && Number.isFinite(wait) ? Math.max(0, wait) : 0,
      easing,
      useNativeDriver: true,
    });
    animation.start(({ finished }) => {
      if (current && finished) finish();
    });
    return () => {
      current = false;
      animation.stop();
    };
  }, [show, progress, duration, reduceMotion, easing]);
  return { progress, present: mounted || show };
}
// Match the web turnstile. An ease-out on exit leaves a nearly blank tail.
const enter = Easing.bezier(0.15, 0.7, 0.25, 1);
const exit = Easing.bezier(0.75, 0, 0.85, 0.3);
export function Transition({
  show,
  appear = false,
  retainSpace = false,
  preset = "turnstile",
  duration = 260,
  delay = 0,
  onEntered,
  onExited,
  style,
  ...props
}: TransitionProps) {
  const { progress, present } = usePresence({
    show,
    appear,
    duration,
    delay,
    onEntered,
    onExited,
  });
  const motion = useMemo(() => {
    const from = (start: number, end = 0) =>
      progress.interpolate({ inputRange: [0, 1], outputRange: [start, end] });
    switch (preset) {
      case "turnstile":
        return {
          transformOrigin: "left center",
          transform: [
            { perspective: 1200 },
            {
              rotateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: ["78deg", "0deg"],
              }),
            },
          ],
        };
      case "slide":
        return { transform: [{ translateX: from(48) }] };
      case "continuum":
        return {
          transform: [{ translateY: from(32) }, { scale: from(0.92, 1) }],
        };
      case "fade":
        return {};
    }
  }, [progress, preset]);
  if (!present && !retainSpace) return null;
  return (
    <Animated.View
      {...props}
      {...(!show && {
        pointerEvents: "none",
        accessibilityElementsHidden: true,
        importantForAccessibility: "no-hide-descendants",
      })}
      style={[style, { opacity: progress }, motion]}
    />
  );
}

export interface StaggerProps {
  children: ReactNode;
  step?: number;
  preset?: TransitionPreset;
}
export function Stagger({
  children,
  step = 60,
  preset = "continuum",
}: StaggerProps) {
  return (
    <>
      {Children.map(children, (child, index) =>
        child == null ? null : (
          <Transition show appear delay={index * step} preset={preset}>
            {child}
          </Transition>
        ),
      )}
    </>
  );
}
