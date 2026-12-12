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
export function useTileNavigation<Key extends string = string>() {
  const [phase, setPhase] = useState<Phase>("board-mount");
  const [current, setCurrent] = useState<Key | null>(null);
  const [desired, setDesired] = useState<Key | null>(null);
  const target = useRef<Key | null>(null);
  const returnKey = useRef<Key | null>(null);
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
      const frame = requestAnimationFrame(() =>
        setPhase(phase === "board-mount" ? "board-enter" : "detail-enter"),
      );
      return () => cancelAnimationFrame(frame);
    }
    if (phase === "board" && desired !== null) setPhase("board-exit");
    if (phase === "detail" && desired !== current) setPhase("detail-exit");
  }, [phase, current, desired]);

  function exited() {
    setCurrent(target.current);
    setPhase(target.current === null ? "board-enter" : "detail-mount");
  }
  const boardProps = {
    show: phase === "board" || phase === "board-enter",
    duration: phase === "board-enter" ? 300 : undefined,
    direction: (phase === "board-exit"
      ? "forward"
      : "backward") as TransitionDirection,
    onExited: exited,
    onEntered() {
      setPhase("board");
      if (returnKey.current !== null && target.current === null) {
        triggers.current.get(returnKey.current)?.focus({ preventScroll: true });
        returnKey.current = null;
      }
    },
  };
  const transitionProps = {
    show: phase === "detail-enter" || phase === "detail",
    direction: (phase === "detail-exit"
      ? "backward"
      : "forward") as TransitionDirection,
    onExited: exited,
    onEntered() {
      setPhase("detail");
      if (target.current === current)
        headingRef.current?.focus({ preventScroll: true });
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
