"use client";
import {
  forwardRef,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from "react";
import { slideViews, type SlideSnapshot } from "./slideViews.js";
import type { TransitionDirection } from "./Transition.js";
import { useEnvironment } from "./useEnvironment.js";

export interface ViewTransitionProps extends ComponentPropsWithoutRef<"div"> {
  /** Stable identity of the current screen. Changes to its content alone do not move it. */
  viewKey: string;
  /** Use backward for Back or an earlier view. @default forward */
  direction?: TransitionDirection;
  /** Slide duration in milliseconds. Zero disables motion. @default 420 */
  duration?: number;
  /** Called once after a key change settles at natural height, including instant changes. Skips initial mount and interrupted destinations. */
  onSettled?: (viewKey: string) => void;
}

type View = { key: string; content: ReactNode };
/** Switch between keyed views. Keep shared controls outside and use distinct IDs and refs in each view. */
export const ViewTransition = forwardRef<HTMLDivElement, ViewTransitionProps>(
  function ViewTransition(
    {
      viewKey,
      direction = "forward",
      duration = 420,
      onSettled,
      className = "",
      children,
      ...props
    },
    ref,
  ) {
    const { hidden, reduced } = useEnvironment();
    const ms =
      hidden || reduced || props.hidden || !Number.isFinite(duration)
        ? 0
        : Math.max(0, duration);
    const root = useRef<HTMLDivElement>(null);
    useImperativeHandle(ref, () => root.current!, []);
    const interrupted = useRef<SlideSnapshot["current"]>(null);
    const [views, setViews] = useState<{ current: View; previous?: View }>(
      () => ({ current: { key: viewKey, content: children } }),
    );
    const { current, previous } = views;
    if (current.key !== viewKey || !Object.is(current.content, children)) {
      // Retain the last committed tree under its original key, including its local state.
      setViews({
        current: { key: viewKey, content: children },
        previous: current.key === viewKey ? previous : ms ? current : undefined,
      });
    }
    useLayoutEffect(() => {
      if (!previous) {
        interrupted.current = null;
        return;
      }
      const settle = () =>
        setViews((state) =>
          state.previous === previous ? { current: state.current } : state,
        );
      const node = root.current!;
      const outgoing = node.firstElementChild as HTMLElement;
      const incoming = node.lastElementChild as HTMLElement;
      if (!ms || !incoming.animate) {
        settle();
        return;
      }
      const sign =
        (direction === "forward" ? 1 : -1) *
        (getComputedStyle(node).direction === "rtl" ? -1 : 1);
      return slideViews(
        node,
        outgoing,
        incoming,
        sign,
        ms,
        settle,
        interrupted,
      );
    }, [previous, ms, direction]);
    // Wait until the outgoing tree and animated height have both been removed.
    const last = useRef<string | null>(viewKey);
    useLayoutEffect(() => {
      if (previous) last.current = null;
      else if (last.current !== viewKey) {
        last.current = viewKey;
        onSettled?.(viewKey);
      }
    }, [previous, viewKey, onSettled]);
    return (
      <div
        {...props}
        ref={root}
        className={`wp-views ${className}`}
        data-sliding={!!previous || undefined}
      >
        {previous && (
          <div key={previous.key} data-leaving inert aria-hidden="true">
            {previous.content}
          </div>
        )}
        <div key={current.key} data-view={current.key}>
          {current.content}
        </div>
      </div>
    );
  },
);
