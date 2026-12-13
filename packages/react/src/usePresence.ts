"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

export const useBrowserLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

type Phase = "entering" | "entered" | "exiting" | "exited";
type State = { target: boolean; phase: Phase };

/** Synchronize inertness during render. Only report a completed run after
 * the terminal DOM commit, using the latest callback for that destination. */
export function usePresence(
  show: boolean,
  appear: boolean,
  onEntered?: () => void,
  onExited?: () => void,
) {
  const [state, setState] = useState<State>(() => ({
    target: show,
    phase: show ? (appear ? "entering" : "entered") : "exited",
  }));
  if (state.target !== show)
    setState({ target: show, phase: show ? "entering" : "exiting" });

  const completion = useRef<State | null>(null);
  useBrowserLayoutEffect(() => {
    if (completion.current !== state) return;
    completion.current = null;
    (show ? onEntered : onExited)?.();
  }, [state, show, onEntered, onExited]);

  // The state setter is stable. A cancelled run must never call this function.
  const finish = useCallback((target: boolean) => {
    const finalState: State = { target, phase: target ? "entered" : "exited" };
    completion.current = finalState;
    setState(finalState);
  }, []);
  return [state.phase, finish] as const;
}

/** A hidden document may suspend animation frames indefinitely. Never leave a
 * navigation handoff waiting for the compositor or a preparation frame. */
export function watchMotion(settle: () => void) {
  const media = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  const skip = () => document.hidden || media?.matches;
  const check = () => {
    if (skip()) settle();
  };
  media?.addEventListener?.("change", check);
  document.addEventListener("visibilitychange", check);
  return {
    skip: skip(),
    dispose() {
      media?.removeEventListener?.("change", check);
      document.removeEventListener("visibilitychange", check);
    },
  };
}

export function turnEasing(entering: boolean) {
  return entering
    ? "cubic-bezier(0.15, 0.7, 0.25, 1)"
    : "cubic-bezier(0.75, 0, 0.85, 0.3)";
}
