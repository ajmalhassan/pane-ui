"use client";
import {
  useCallback,
  useContext,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type PointerEvent,
} from "react";
import { NavigationContext } from "./phoneNavigation.js";
import { loopIndex, phonePivotTracks as tracks } from "./phoneKit.js";
import { useEnvironment } from "./useEnvironment.js";
import type { PanoramaItem } from "./Panorama.js";

export interface PhonePanoramaProps {
  title: string;
  items: readonly PanoramaItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  background?: ReactNode;
  /** Let marked children in a list own their page transition. */
  splitRows?: boolean;
  dir?: "ltr" | "rtl";
  className?: string;
  variant?: "panorama" | "pivot";
}
interface Drag {
  id: number;
  x: number;
  y: number;
  last: number;
  at: number;
  velocity: number;
  locked: boolean;
  strides: number[];
}
function labelStrides(host: HTMLElement) {
  const strip = host.querySelector<HTMLElement>(":scope > [role=tablist]")!;
  const gap = parseFloat(getComputedStyle(strip).columnGap) || 0;
  return Array.from(
    strip.querySelectorAll("button"),
    (tab) => tab.offsetWidth + gap,
  );
}
function timing([time, position]: number[][], start: number) {
  return (
    "linear(" +
    time
      .map((t, i) => Math.abs(start - position[i]) + " " + t * 100 + "%")
      .join(",") +
    ")"
  );
}
const labelEase = timing(tracks.label, 1);
const bodyEase = timing(tracks.body, 1);
const exitEase = timing(tracks.exitPosition, 0);
const ease =
  "linear(0,.26,.45,.595,.7,.78,.835,.88,.912,.94,.96,.974,.984,.991,.995,.998,1)";
/** A circular hub. One copy of each panel survives visits and wraparound. */
export function PhonePanorama({
  title,
  items,
  value,
  defaultValue,
  onValueChange,
  background,
  splitRows,
  dir = "ltr",
  className = "",
  variant = "panorama",
}: PhonePanoramaProps) {
  const pivot = variant === "pivot";
  const [local, setLocal] = useState(defaultValue);
  const count = items.length;
  const index = Math.max(
    0,
    items.findIndex((i) => i.id === (value ?? local)),
  );
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const suppress = useRef(false);
  const rtl = dir === "rtl" ? -1 : 1;
  const { reduced, hidden } = useEnvironment();
  const speed = useContext(NavigationContext)?.speed ?? 1;
  const instant = reduced || hidden || !(speed > 0);
  const step = useRef(0);
  const previous = useRef(index);
  const [release, settle] = useState(0);
  function choose(i: number) {
    const next = items[loopIndex(i, count)];
    if (!next || next === items[index]) return;
    if (value === undefined) setLocal(next.id);
    onValueChange?.(next.id);
  }
  const paint = useCallback(
    (host: HTMLElement, origin: number, offset: number, shift = 0) => {
      const panels = host.querySelectorAll<HTMLElement>(
        ":scope > [data-track] > [role=tabpanel]",
      );
      for (const [i, panel] of panels.entries()) {
        let relative = loopIndex(i - origin, count);
        if (relative > count / 2 || (relative === count / 2 && offset < 0))
          relative -= count;
        if (
          count === 2 &&
          offset === 0 &&
          step.current === 0 &&
          i !== origin &&
          panel.dataset.side === "right"
        )
          relative = -1;
        panel.style.transform =
          "translate3d(" + (relative - offset) * 100 * rtl + "%,0,0)";
      }
      // Keep tab order stable for assistive tech. Visual order is cyclic, with
      // the selected label at the leading edge even if every label would fit.
      const strip = host.querySelector<HTMLElement>(":scope > [role=tablist]");
      if (strip) {
        const before =
          shift < 0
            ? index
            : shift > 0 || offset >= 0
              ? origin
              : loopIndex(origin - 1, count);
        const distance =
          shift || offset
            ? (drag.current?.strides ?? labelStrides(host))[before]
            : 0;
        strip.style.translate = rtl * (shift - offset) * distance + "px";
      }
      const word = host.querySelector<HTMLElement>(":scope > [data-word]");
      const backdrop = host.querySelector<HTMLElement>(
        ":scope > [data-scenery]",
      );
      const progress = (origin + offset) / Math.max(count, 1);
      if (word && !pivot)
        word.style.transform = "translateX(" + -rtl * progress * 50 + "%)";
      if (backdrop)
        backdrop.style.transform = "translateX(" + -rtl * progress * 25 + "%)";
    },
    [count, pivot, rtl, index],
  );
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const from = previous.current;
    previous.current = index;
    const offset = step.current;
    const shift =
      from === index
        ? 0
        : count === 2 && offset < 0
          ? -1
          : loopIndex(index - from, count) === 1
            ? 1
            : loopIndex(from - index, count) === 1
              ? -1
              : 0;
    step.current = 0;
    drag.current = null;
    const animated = !instant && (shift !== 0 || offset !== 0);
    el.style.setProperty("--wp-hub-time", "0ms");
    const fades: Animation[] = [];
    if (animated) {
      const tap = pivot && !offset && !!shift;
      const duration = (tap ? tracks.duration : pivot ? 350 : 450) / speed;
      const strip = el.querySelector<HTMLElement>(":scope > [role=tablist]");
      if (strip) strip.style.transitionTimingFunction = tap ? labelEase : ease;
      const panels = el.querySelectorAll<HTMLElement>(
        ":scope > [data-track] > [role=tabpanel]",
      );
      for (const [i, panel] of panels.entries()) {
        panel.style.transitionDuration = i === from || i === index ? "" : "0ms";
        panel.style.transitionTimingFunction = tap
          ? i === from
            ? exitEase
            : bodyEase
          : ease;
        if (tap && panel.animate && (i === from || i === index)) {
          const [time, values] =
            i === from ? tracks.exitOpacity : tracks.opacity;
          fades.push(
            panel.animate(
              time.map((offset, k) => ({ offset, opacity: values[k] })),
              { duration },
            ),
          );
        }
        panel.dataset.side =
          count === 2 && i === from && i !== index && offset >= 0
            ? "right"
            : "";
      }
      paint(el, from, offset || shift * 0.0001, shift);
      void el.offsetWidth;
      el.style.setProperty("--wp-hub-time", duration + "ms");
    }
    paint(el, index, 0);
    return () => {
      for (const fade of fades) fade.cancel();
    };
  }, [index, count, rtl, instant, release, pivot, paint, speed]);
  function finish(e: PointerEvent<HTMLDivElement>, cancel = false) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.locked) return;
    const p = step.current;
    const velocity = e.timeStamp - d.at < 90 ? d.velocity : 0;
    const direction = Math.sign(p);
    if (
      !cancel &&
      velocity * direction > -0.45 &&
      (Math.abs(p) >= 0.2 ||
        (Math.abs(p) >= 0.035 && direction * velocity >= 0.45))
    )
      choose(index + direction);
    settle((n) => n + 1);
  }
  if (!count) return null;
  return (
    <div
      className={"wp-phone-hub " + className}
      ref={root}
      dir={dir}
      data-variant={variant}
      onPointerDown={(e) => {
        suppress.current = false;
        if (
          count < 2 ||
          !e.isPrimary ||
          e.button !== 0 ||
          (e.target as HTMLElement).closest(
            "input,textarea,select,[role=spinbutton],[data-no-swipe]",
          )
        )
          return;
        drag.current = {
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          last: e.clientX,
          at: e.timeStamp,
          velocity: 0,
          locked: false,
          strides: labelStrides(e.currentTarget),
        };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || e.pointerId !== d.id) return;
        const dx = e.clientX - d.x,
          dy = e.clientY - d.y;
        if (!d.locked) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 10) return;
          if (Math.abs(dx) <= Math.abs(dy)) {
            drag.current = null;
            return;
          }
          d.locked = true;
          suppress.current = true;
          e.currentTarget.setPointerCapture(d.id);
          e.currentTarget.style.setProperty("--wp-hub-time", "0ms");
        }
        const dt = e.timeStamp - d.at;
        if (dt > 0) d.velocity = (rtl * (d.last - e.clientX)) / dt;
        d.last = e.clientX;
        d.at = e.timeStamp;
        step.current = Math.max(
          -1,
          Math.min(
            1,
            (-dx * rtl) /
              Math.max(1, e.currentTarget.clientWidth * (pivot ? 1 : 0.9)),
          ),
        );
        if (!instant) paint(e.currentTarget, index, step.current);
      }}
      onPointerUp={(e) => finish(e)}
      onPointerCancel={(e) => finish(e, true)}
      onLostPointerCapture={(e) => {
        // Taking capture from a touched child bubbles its loss through the hub.
        if (e.target === e.currentTarget) finish(e, true);
      }}
      onClickCapture={(e) => {
        if (suppress.current && e.detail) {
          e.preventDefault();
          e.stopPropagation();
          suppress.current = false;
        }
      }}
    >
      {background && (
        <div data-scenery="" data-phone-part="background" aria-hidden="true">
          {background}
        </div>
      )}
      <h2
        tabIndex={-1}
        data-phone-heading=""
        data-word=""
        data-phone-part="title"
        style={{ transitionTimingFunction: ease }}
      >
        {title}
      </h2>
      <div
        role="tablist"
        aria-label={title}
        data-phone-part="heading"
        style={{ transitionTimingFunction: ease }}
      >
        {items.map((item, i) => (
          <button
            type="button"
            key={item.id}
            role="tab"
            style={{ order: loopIndex(i - index, count) }}
            aria-selected={index === i}
            aria-controls={id + "-panel" + i}
            id={id + "-tab" + i}
            tabIndex={index === i ? 0 : -1}
            onClick={() => choose(i)}
            onKeyDown={(e) => {
              const n =
                e.key === "ArrowRight"
                  ? i + rtl
                  : e.key === "ArrowLeft"
                    ? i - rtl
                    : e.key === "Home"
                      ? 0
                      : e.key === "End"
                        ? count - 1
                        : null;
              if (n === null) return;
              e.preventDefault();
              choose(n);
              document
                .getElementById(id + "-tab" + loopIndex(n, count))
                ?.focus({ preventScroll: true });
            }}
          >
            {item.label}
          </button>
        ))}
        {count > 1 && (
          <span aria-hidden="true" data-leading="">
            {items[loopIndex(index - 1, count)].label}
          </span>
        )}
      </div>
      <div data-track="" data-phone-part={splitRows ? undefined : "content"}>
        {items.map((item, i) => (
          <div
            key={item.id}
            role="tabpanel"
            id={id + "-panel" + i}
            aria-labelledby={id + "-tab" + i}
            tabIndex={index === i ? 0 : -1}
            aria-hidden={i !== index}
            inert={i !== index}
            style={{ transitionTimingFunction: ease }}
          >
            {item.children}
          </div>
        ))}
      </div>
    </div>
  );
}
export function PhonePivot(props: Omit<PhonePanoramaProps, "variant">) {
  return <PhonePanorama {...props} variant="pivot" />;
}
