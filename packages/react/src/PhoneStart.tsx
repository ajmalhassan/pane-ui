"use client";
import { createTileTracker } from "./tileReveal.js";
import { revealElement } from "./revealElement.js";
import { phoneTileStyle } from "./phoneTileStyle.js";
import { NavigationContext } from "./phoneNavigation.js";
import { useContext, useRef, useState } from "react";
import { TileSequence, type TileSequenceProps } from "./TileSequence.js";
import {
  fitTileLayout,
  type TileMinimum,
  type TileSpan,
} from "./TileEditor.js";
import { useBrowserLayoutEffect } from "./usePresence.js";
import { startWave } from "./startWaveWeb.js";

export interface PhoneStartProps
  extends Omit<TileSequenceProps, "mode" | "items"> {
  items: readonly (TileSequenceProps["items"][number] & { span?: TileSpan })[];
  /** Reveal the first new ID on return inside a PhoneScreen or explicit viewport. */
  revealNew?: boolean;
  /** Fit a regular grid to available width and text size. */
  responsive?: boolean | TileMinimum;
  columns?: number;
  gap?: number;
  version?: "8.0" | "8.1";
}

/** The playback rate belongs to this board, including the stagger before each turn. */
export function PhoneStart({
  responsive,
  revealNew,
  columns = 4,
  gap = 8,
  items,
  overlay,
  ...props
}: PhoneStartProps) {
  const saved = useRef<number | undefined>(undefined);
  const tracker = useRef<ReturnType<typeof createTileTracker> | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const probe = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState({ width: 0, fontScale: 1 });
  const auto = !!responsive && !props.renderItems;
  useBrowserLayoutEffect(() => {
    const host = root.current,
      unit = probe.current;
    if (!auto || !host || !unit) return;
    const measure = () => {
      const width = host.clientWidth;
      if (!width) return;
      const fontScale = unit.offsetWidth / 16 || 1;
      setSize((prev) =>
        prev.width === width && prev.fontScale === fontScale
          ? prev
          : { width, fontScale },
      );
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    observer.observe(unit);
    return () => observer.disconnect();
  }, [auto]);
  const layout = auto
    ? fitTileLayout(
        items.map((item) => ({
          id: item.id,
          span: item.span ?? {
            columns:
              item.size === "wide" || item.size === "hero"
                ? columns
                : Math.min(2, columns),
            rows: 2,
          },
        })),
        {
          ...size,
          columns,
          gap,
          ...(typeof responsive === "object" ? responsive : {}),
        },
      )
    : null;
  const gutter = size.width
    ? Math.max(0, Math.min(gap, size.width / columns))
    : gap;
  const row = Math.max(0, (size.width + gutter) / columns - gutter);
  return (
    <StartSequence
      boardRef={root}
      prepareTiles={(nodes) => {
        // WebKit can discard the offset when the stack hides a viewport.
        // Restore it before measuring the wave or revealing a new tile.
        const pane =
          props.viewportRef?.current ??
          root.current?.closest<HTMLElement>(".wp-phone-scroll");
        if (!props.show) saved.current ??= pane?.scrollTop;
        else if (saved.current !== undefined) {
          if (pane) pane.scrollTop = saved.current;
          saved.current = undefined;
        }
        if (!revealNew) {
          tracker.current = null;
          return;
        }
        const track = (tracker.current ??= createTileTracker());
        const added = track(props.show, items);
        if (!added) return;
        const node = nodes.get(added.id);
        if (!node || node.closest("[inert],[hidden]")) return;
        revealElement(node, added === items[0] ? "first" : "tile", pane);
        node
          .querySelector<HTMLElement>(
            'button:enabled,a[href],input:enabled,[tabindex="0"]',
          )
          ?.focus({ preventScroll: true });
      }}
      items={
        layout
          ? items.map((item, index) => {
              const { columns: across, rows } = layout[index].span;
              return { ...item, area: "span " + rows + " / span " + across };
            })
          : items
      }
      overlay={
        auto ? (
          <>
            <span
              ref={probe}
              aria-hidden="true"
              style={{
                position: "absolute",
                width: "1rem",
                height: 0,
                minHeight: 0,
                visibility: "hidden",
              }}
            />
            {overlay}
          </>
        ) : (
          overlay
        )
      }
      {...props}
      style={{
        ...(layout
          ? {
              gridTemplateColumns: "repeat(" + columns + ", minmax(0, 1fr))",
              gridAutoRows: "minmax(" + row + "px, auto)",
              gap: gutter,
              "--wp-tile-unit": "0px",
            }
          : {}),
        ...props.style,
      }}
    />
  );
}

export function StartSequence({
  speed: rate,
  version: profile,
  boardRef,
  ...props
}: Omit<TileSequenceProps, "mode"> &
  Pick<PhoneStartProps, "version"> & {
    prepareTiles?: React.ComponentProps<typeof TileSequence>["prepareTiles"];
    boardRef?: import("react").Ref<HTMLDivElement>;
  }) {
  const nav = useContext(NavigationContext);
  const speed = rate ?? nav?.speed ?? 1;
  const version = profile ?? nav?.version;
  return (
    <TileSequence
      ref={boardRef}
      {...props}
      data-phone-tiles=""
      style={{
        ...phoneTileStyle(speed),
        ...(props.renderItems ? { display: "block" } : {}),
        ...props.style,
      }}
      mode={
        version === "8.0"
          ? classicWave
          : version === "8.1"
            ? originalWave
            : startWave
      }
      speed={speed}
    />
  );
}

const originalWave: typeof startWave = (root, tiles, id, entering, frame, ms) =>
  startWave(root, tiles, id, entering, frame, ms, "8.1");

const classicWave: typeof startWave = (root, tiles, id, entering, frame, ms) =>
  startWave(root, tiles, id, entering, frame, ms, "8.0");
