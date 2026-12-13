"use client";

import {
  forwardRef,
  useImperativeHandle,
  useRef,
  type HTMLAttributes,
} from "react";
import {
  useBrowserLayoutEffect,
  usePresence,
  watchMotion,
  turnEasing,
} from "./usePresence.js";

export type TransitionPreset = "turnstile" | "slide" | "continuum" | "fade";
export type TransitionDirection = "forward" | "backward";
export interface TransitionProps extends HTMLAttributes<HTMLDivElement> {
  show: boolean;
  /** Animate an initially visible surface on mount. @default false */
  appear?: boolean;
  /** Preserve inert layout while a longer sibling exit finishes. */
  retainSpace?: boolean;
  preset?: TransitionPreset;
  direction?: TransitionDirection;
  /** Duration in milliseconds. Zero disables motion. */
  duration?: number;
  onEntered?: () => void;
  onExited?: () => void;
}

function endpoint(
  preset: TransitionPreset,
  direction: TransitionDirection,
  entering: boolean,
): Keyframe {
  const sign = (direction === "forward" ? 1 : -1) * (entering ? 1 : -1);
  switch (preset) {
    case "turnstile":
      return {
        opacity: 0,
        transform: `perspective(1200px) rotateY(${sign * 78}deg)`,
      };
    case "slide":
      return { opacity: 0, transform: `translateX(${sign * 48}px)` };
    case "continuum":
      return {
        opacity: 0,
        transform: `translateY(${sign * 32}px) scale(${sign > 0 ? 0.92 : 1.06})`,
      };
    case "fade":
      return { opacity: 0, transform: "none" };
  }
}

/** Router-independent presence. Initial visible content is immediately readable. */
export const Transition = forwardRef<HTMLDivElement, TransitionProps>(
  function Transition(
    {
      show,
      appear = false,
      retainSpace = false,
      preset = "turnstile",
      direction = "forward",
      duration = 260,
      onEntered,
      onExited,
      children,
      className,
      ...props
    },
    forwardedRef,
  ) {
    const node = useRef<HTMLDivElement>(null);
    const [phase, finish] = usePresence(show, appear, onEntered, onExited);
    const snapshot = useRef<Keyframe | null>(null);
    useImperativeHandle(forwardedRef, () => node.current!, []);

    useBrowserLayoutEffect(() => {
      const element = node.current;
      if (!element || (phase !== "entering" && phase !== "exiting")) return;
      let current = true;
      let completed = false;
      let animation: Animation | undefined;
      const entering = phase === "entering";
      const settle = () => {
        if (!current || completed) return;
        completed = true;
        snapshot.current = null;
        // Retain the final frame until the hidden/entered DOM commit.
        // The layout-effect cleanup then releases fill ownership safely.
        finish(show);
      };
      const motion = watchMotion(settle);
      const milliseconds = Number.isFinite(duration)
        ? Math.max(0, duration)
        : 260;
      if (
        props.hidden ||
        motion.skip ||
        milliseconds === 0 ||
        typeof element.animate !== "function"
      ) {
        settle();
      } else {
        const visible: Keyframe = { opacity: 1, transform: "none" };
        const from =
          snapshot.current ??
          (entering ? endpoint(preset, direction, true) : visible);
        // Own the origin in the effect so a direction attribute change cannot
        // move an interrupted turnstile before its displayed frame is sampled.
        const transformOrigin =
          from.transformOrigin ??
          ((direction === "forward") === entering
            ? "left center"
            : "right center");
        snapshot.current = null;
        try {
          animation = element.animate(
            [
              { ...from, transformOrigin },
              {
                ...(entering ? visible : endpoint(preset, direction, false)),
                transformOrigin,
              },
            ],
            {
              duration: milliseconds,
              easing: turnEasing(entering),
              fill: "both",
            },
          );
          // Rejection (including external cancellation) must not strand presence.
          void animation.finished.then(settle, settle);
        } catch {
          settle();
        }
      }
      return () => {
        current = false;
        motion.dispose();
        if (animation) {
          if (!completed) {
            // Read while the previous animation still owns the displayed frame.
            const displayed = window.getComputedStyle(element);
            snapshot.current = {
              opacity: displayed.opacity,
              transform: displayed.transform,
              transformOrigin: displayed.transformOrigin,
            };
          }
          animation.cancel();
        }
      };
    }, [phase, finish, show, props.hidden, preset, direction, duration]);

    const unavailable = !show || phase === "exited";
    return (
      <div
        {...props}
        ref={node}
        className={["wp-transition", className].filter(Boolean).join(" ")}
        data-state={phase}
        data-preset={preset}
        data-direction={direction}
        hidden={(phase === "exited" && !retainSpace) || props.hidden}
        style={
          phase === "exited" && retainSpace
            ? { ...props.style, visibility: "hidden" }
            : props.style
        }
        inert={unavailable || props.inert}
        aria-hidden={unavailable ? true : props["aria-hidden"]}
      >
        {phase !== "exited" || retainSpace ? children : null}
      </div>
    );
  },
);
