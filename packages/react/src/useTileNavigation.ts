"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { TransitionDirection } from "./Transition.js";

type Phase =
  | "board-mount"
  | "board-enter"
  | "board"
  | "board-exit"
  | "detail-mount"
  | "detail-enter"
  | "detail"
  | "detail-exit";

/** Owns presence and focus. Call navigate for link activations and router changes.
 * Keep the board and Transition mounted until their exits have completed. */
export function useTileNavigation<Key extends string = string>({
  initial = null,
  appear = false,
  revealFocus = false,
}: {
  /** Initial destination for server rendering. */
  initial?: Key | null;
  /** Mount the active surface with its own appear animation. */
  appear?: boolean;
  /** Bring offscreen focus targets into view after a screen change. */
  revealFocus?: boolean;
} = {}) {
  const [phase, setPhase] = useState<Phase>(
    initial !== null ? "detail" : appear ? "board-enter" : "board-mount",
  );
  const [current, setCurrent] = useState<Key | null>(initial);
  const [desired, setDesired] = useState<Key | null>(initial);
  const target = useRef<Key | null>(initial);
  const returnKey = useRef<Key | null>(initial);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const triggers = useRef(new Map<Key, HTMLElement>());
  const triggerRef = useCallback(
    (key: Key) => (element: HTMLElement | null) => {
      if (element) triggers.current.set(key, element);
      else triggers.current.delete(key);
    },
    [],
  );
  const navigate = useCallback((key: Key | null) => {
    target.current = key;
    if (key !== null) returnKey.current = key;
    setDesired(key);
  }, []);

  useEffect(() => {
    if (phase === "board-mount" || phase === "detail-mount") {
      // Presence owns preparation and visibility. An extra animation frame
      // here would strand navigation in a background document.
      setPhase(phase === "board-mount" ? "board-enter" : "detail-enter");
      return;
    }
    // Reversing history while either surface is in flight must redirect
    // that surface before the old destination can claim focus.
    if (desired === current) {
      if (phase === "board-exit") setPhase("board-enter");
      if (phase === "detail-exit") setPhase("detail-enter");
    } else if (phase === "board" || phase === "board-enter") {
      setPhase("board-exit");
    } else if (phase === "detail" || phase === "detail-enter") {
      setPhase("detail-exit");
    }
  }, [phase, current, desired]);

  function exited() {
    setCurrent(target.current);
    setPhase(
      target.current === null
        ? "board-enter"
        : appear
          ? "detail-enter"
          : "detail-mount",
    );
  }
  const boardProps = {
    appear,
    show: phase === "board" || phase === "board-enter",
    duration: phase === "board-enter" ? 300 : undefined,
    direction: (phase === "board-exit"
      ? "forward"
      : "backward") as TransitionDirection,
    onExited: exited,
    onEntered() {
      setPhase("board");
      if (returnKey.current !== null && target.current === null) {
        const button = triggers.current.get(returnKey.current);
        button?.focus({ preventScroll: true });
        if (revealFocus) button?.scrollIntoView?.({ block: "nearest" });
        returnKey.current = null;
      }
    },
  };
  const transitionProps = {
    appear: appear && phase === "detail-enter",
    show: phase === "detail-enter" || phase === "detail",
    direction: (phase === "detail-exit"
      ? "backward"
      : "forward") as TransitionDirection,
    onExited: exited,
    onEntered() {
      setPhase("detail");
      if (target.current === current) {
        headingRef.current?.focus({ preventScroll: true });
        if (revealFocus)
          headingRef.current?.scrollIntoView?.({ block: "nearest" });
      }
    },
  };
  return {
    phase,
    current,
    navigate,
    triggerRef,
    headingRef,
    boardProps,
    transitionProps,
    boardVisible: phase.startsWith("board"),
  };
}
