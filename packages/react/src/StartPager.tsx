"use client";
import {
  useRef,
  useReducer,
  useLayoutEffect,
  type ReactNode,
  type PointerEvent,
} from "react";
import {
  startAxis,
  startDuration,
  startEase,
  startOffset,
  startTarget,
  type StartPage,
} from "./startMotion.js";
import { recentVelocity, type MotionSample } from "./panoramaMotion.js";
import { useEnvironment } from "./useEnvironment.js";

export interface StartPagerProps {
  start: ReactNode;
  apps: ReactNode;
  value: StartPage;
  onValueChange: (page: StartPage) => void;
  disabled?: boolean;
  dir?: "ltr" | "rtl";
}

interface Drag {
  id: number;
  x: number;
  y: number;
  width: number;
  from: number;
  axis: ReturnType<typeof startAxis>;
  samples: MotionSample[];
}

const curve =
  "linear(" +
  Array.from({ length: 33 }, (_, i) => startEase(i / 32).toFixed(5)).join(",") +
  ")";
function transform(sign: number, p: number) {
  return "translate3d(" + -100 * sign * p + "%,0,0)";
}

/** Two independent scroll surfaces in a bounded viewport. Supply a height on the parent. */
export function StartPager({
  start,
  apps,
  value,
  onValueChange,
  disabled = false,
  dir = "ltr",
}: StartPagerProps) {
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const suppress = useRef(false);
  const { hidden, reduced } = useEnvironment();
  const index = value === "apps" ? 1 : 0;
  const sign = dir === "rtl" ? -1 : 1;
  const instant = reduced || hidden;
  const [release, settle] = useReducer((n) => n + 1, 0);
  const lastRelease = useRef(release);
  // The strip is painted directly during a drag. React only owns the committed page.
  const initial = useRef(transform(sign, index));
  useLayoutEffect(() => {
    const el = track.current!;
    const current = drag.current;
    drag.current = null;
    if (current && el.hasPointerCapture?.(current.id))
      el.releasePointerCapture(current.id);
    const duration =
      lastRelease.current === release
        ? startDuration.tap
        : startDuration.release;
    lastRelease.current = release;
    el.style.transition = instant
      ? "none"
      : "transform " + duration + "ms " + curve;
    el.style.transform = transform(sign, index);
  }, [index, sign, instant, disabled, release]);

  function end(
    e: PointerEvent<HTMLDivElement>,
    cancel = false,
    id = e.pointerId,
  ) {
    const g = drag.current;
    if (!g || g.id !== id) return;
    drag.current = null;
    const el = e.currentTarget;
    if (el.hasPointerCapture?.(g.id)) el.releasePointerCapture(g.id);
    if (g.axis !== "horizontal") return;
    const dx = sign * (e.clientX - g.x);
    const speed =
      recentVelocity([...g.samples, { x: e.clientX, time: e.timeStamp }]) *
      sign;
    const next = cancel ? index : startTarget(index, dx, speed, g.width);
    // A controlled parent can decline selection. Settle to the committed page.
    settle();
    if (next !== index) onValueChange(next ? "apps" : "start");
  }
  return (
    <div
      data-start-pager=""
      dir={dir}
      style={{ height: "100%", overflow: "clip" }}
    >
      <div
        ref={track}
        style={{
          display: "flex",
          height: "100%",
          transform: initial.current,
          touchAction: disabled ? "auto" : "pan-y pinch-zoom",
        }}
        onPointerDown={(e) => {
          if (!e.isPrimary) {
            if (drag.current) end(e, true, drag.current.id);
            return;
          }
          suppress.current = false;
          if (
            disabled ||
            e.button !== 0 ||
            e.defaultPrevented ||
            (e.target as Element).closest(
              "input,textarea,select,[contenteditable=true]",
            )
          )
            return;
          const width = e.currentTarget.getBoundingClientRect().width;
          if (width)
            drag.current = {
              id: e.pointerId,
              x: e.clientX,
              y: e.clientY,
              width,
              from: index,
              axis: "pending",
              samples: [{ x: e.clientX, time: e.timeStamp }],
            };
        }}
        onPointerMove={(e) => {
          const g = drag.current;
          if (!g || g.id !== e.pointerId || g.axis === "vertical") return;
          const el = e.currentTarget;
          const dx = e.clientX - g.x;
          if (g.axis === "pending") {
            g.axis = startAxis(dx, e.clientY - g.y, g.width);
            if (g.axis !== "horizontal") return;
            suppress.current = true;
            el.setPointerCapture(g.id);
            g.from =
              (-sign * new DOMMatrix(getComputedStyle(el).transform).m41) /
              (el.offsetWidth || g.width);
            el.style.transition = "none";
          }
          e.preventDefault();
          g.samples = g.samples.filter((s) => e.timeStamp - s.time <= 100);
          g.samples.push({ x: e.clientX, time: e.timeStamp });
          if (!instant)
            el.style.transform = transform(
              sign,
              startOffset(g.from, sign * dx, g.width),
            );
        }}
        onPointerUp={(e) => end(e)}
        onPointerCancel={(e) => end(e, true)}
        onLostPointerCapture={(e) => {
          if (e.target === e.currentTarget) end(e, true);
        }}
        onClickCapture={(e) => {
          if (suppress.current && e.detail) {
            e.preventDefault();
            e.stopPropagation();
          }
        }}
      >
        {(["start", "apps"] as const).map((page) => (
          <div
            key={page}
            data-pane={page}
            inert={page !== value}
            aria-hidden={page !== value}
            style={{
              flex: "0 0 100%",
              minWidth: 0,
              overflowY: "auto",
              overflowX: "hidden",
              overscrollBehavior: "contain",
              scrollbarWidth: "none",
            }}
          >
            {page === "start" ? start : apps}
          </div>
        ))}
      </div>
    </div>
  );
}
