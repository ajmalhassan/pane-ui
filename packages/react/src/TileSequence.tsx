"use client";

import {
  forwardRef,
  useImperativeHandle,
  useRef,
  type HTMLAttributes,
  type ReactNode,
  type RefObject,
} from "react";
import {
  useBrowserLayoutEffect,
  usePresence,
  watchMotion,
  turnEasing,
} from "./usePresence.js";
import type { startWave } from "./startWaveWeb.js";
import type { TileAppearance } from "./Tile.js";

export interface TileSequenceItem {
  /** Stable, unique identity, preserved when tiles reorder. */
  id: string;
  content: ReactNode;
  size?: TileAppearance["size"];
  /** Optional named area in a custom CSS grid. */
  area?: string;
}
export interface TileSequenceProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  items: readonly TileSequenceItem[];
  show: boolean;
  /** Animate a visible collection on mount. Server HTML remains visible. */
  appear?: boolean;
  /** Keep exited tiles mounted, invisible and inert during a router handoff. */
  retainSpace?: boolean;
  /** Arrange the measured tile wrappers without changing their positioning context. */
  renderItems?: (tiles: readonly ReactNode[]) => ReactNode;
  /** Static decorations sharing the grid, outside the animated tracks. */
  overlay?: ReactNode;
  /** A tile wave in a shared perspective by default. */
  mode?: "layered" | "group" | "individual" | typeof startWave;
  /** Start wave clipping surface. Defaults to the nearest StartPager or browser viewport. */
  viewportRef?: RefObject<HTMLElement | null>;
  /** Held until last in individual and Start departures. */
  selectedId?: string;
  /** Local playback rate for the whole wave, including delays. Zero settles immediately. */
  speed?: number;
  duration?: number;
  interval?: number;
  direction?: "forward" | "backward";
  onEntered?: () => void;
  onExited?: () => void;
}

function timing(value: number | undefined, fallback: number) {
  return Number.isFinite(value) ? Math.max(0, value!) : fallback;
}

const visible: Keyframe = { opacity: 1, transform: "none" };

/** Coordinated presence; focus and navigation remain controlled by the owner. */
type SequenceProps = TileSequenceProps & {
  prepareTiles?: (nodes: ReadonlyMap<string, HTMLDivElement>) => void;
};
export const TileSequence = forwardRef<HTMLDivElement, SequenceProps>(
  function TileSequence(
    {
      items,
      overlay,
      renderItems = (tiles) => tiles,
      show,
      appear = false,
      retainSpace = false,
      prepareTiles: layout,
      selectedId,
      viewportRef,
      mode = "layered",
      speed = 1,
      duration,
      interval,
      direction = "forward",
      onEntered,
      onExited,
      className,
      ...props
    },
    forwardedRef,
  ) {
    const root = useRef<HTMLDivElement>(null);
    const nodes = useRef(new Map<string, HTMLDivElement>());
    const snapshots = useRef(new Map<string, Keyframe>());
    const [phase, finish] = usePresence(show, appear, onEntered, onExited);
    // Content-only renders do not restart a run. Structural changes do, using
    // sampled frames for surviving wrappers and fresh frames for new ones.
    const identities = JSON.stringify(items.map((item) => item.id));
    useImperativeHandle(forwardedRef, () => root.current!, []);
    useBrowserLayoutEffect(() => {
      layout?.(nodes.current);
    });
    useBrowserLayoutEffect(() => {
      if (phase !== "entering" && phase !== "exiting") return;
      const board = root.current!;
      const layered = mode === "layered";
      const entering = phase === "entering";
      // Only a fresh entrance needs raster preparation. An interrupted wave
      // already has painted surfaces and must reverse without another pause.
      const prepare = entering && layered && snapshots.current.size === 0;
      let preparationFrame = 0;
      const ids: string[] = JSON.parse(identities);
      const backward = direction === "backward";
      const tileOrder =
        mode === "individual" && (!entering || backward)
          ? ids
              .filter((id) => id !== selectedId)
              .concat(ids.filter((id) => id === selectedId))
          : ids;
      // A backward entrance retraces the departure, including the selected tile.
      if (layered ? !entering : entering && backward) tileOrder.reverse();
      const sign = backward !== entering ? 1 : -1;
      // Group-only mode owns the root. Layered mode projects each tile through
      // the same camera without moving the upper rows ahead of their wave.
      const group = mode === "group";
      const tracks = group ? ["group"] : tileOrder;
      // Layout coordinates are unaffected by in-flight transforms. The positioned
      // root is the offset parent, so every leaf can address one camera.
      const width = board.clientWidth || 1;
      const height = board.clientHeight ?? 0;
      const perspective = width * 2.45;
      const travel = width * 0.108;
      const animations: {
        id: string;
        element: HTMLDivElement;
        animation: Animation;
      }[] = [];
      let current = true;
      let completed = false;
      const settle = () => {
        if (!current || completed) return;
        completed = true;
        snapshots.current.clear();
        // Keep fill ownership until the terminal DOM commit. Canceling here
        // exposes the resting tiles while React is still scheduling that commit.
        // The layout-effect cleanup releases the animations after it is safe.
        finish(show);
      };
      const motion = watchMotion(settle);
      const milliseconds = timing(duration, layered ? 220 : 260);
      const spacing = Math.min(
        timing(interval, layered ? 33 : 40),
        240 / Math.max(1, tileOrder.length - 1),
      );
      if (
        !ids.length ||
        props.hidden ||
        motion.skip ||
        milliseconds === 0 ||
        !timing(speed, 0)
      )
        settle();
      else {
        // Starting an animation invalidates style/layout. Read the whole wave
        // first so each subsequent tile does not force another layout flush.
        const wave =
          typeof mode === "function"
            ? mode(
                board,
                nodes.current,
                selectedId,
                entering,
                viewportRef?.current,
                duration,
              )
            : undefined;
        const hidden: Keyframe = {
          opacity: 0,
          transform: layered
            ? `perspective(${perspective}px) translateX(${sign * travel}px) rotateY(${sign * 88}deg)`
            : `perspective(1200px) rotateY(${sign * 78}deg)`,
        };
        // Keep matching transform lists at both endpoints. Interpolating from
        // "none" can take a different matrix decomposition path across engines.
        const resting: Keyframe = layered
          ? {
              opacity: 1,
              transform: `perspective(${perspective}px) translateX(0px) rotateY(0deg)`,
            }
          : visible;
        const measuredTracks = tracks.map((key) => {
          const element = group ? board : nodes.current.get(key);
          return [
            key,
            element,
            layered ? element?.offsetLeft ?? 0 : 0,
            layered ? element?.offsetTop ?? 0 : 0,
          ] as const;
        });
        for (const [
          index,
          [key, element, left, top],
        ] of measuredTracks.entries()) {
          const id = group ? "group" : "tile:" + key;
          if (!element?.animate) continue;
          const sampled = snapshots.current.get(id);
          const from = sampled ?? (entering ? hidden : resting);
          const transformOrigin =
            from.transformOrigin ??
            (layered
              ? `${(sign < 0 ? 0 : width) - left}px ${height / 2 - top}px`
              : sign > 0
                ? "left center"
                : "right center");
          try {
            const animation = wave
              ? wave(element, key, sampled)
              : element.animate(
                  [
                    // Zero alpha lets browsers skip rasterizing delayed tiles until
                    // they move. Subpixel alpha prepares them without a visible flash.
                    {
                      ...from,
                      ...(prepare ? { opacity: 0.001 } : {}),
                      transformOrigin,
                    },
                    { ...(entering ? resting : hidden), transformOrigin },
                  ],
                  {
                    duration: milliseconds,
                    // Interrupted frames move immediately; replaying their old stagger
                    // would freeze partially turned tiles at the reversal point.
                    delay: sampled || group ? 0 : index * spacing,
                    easing: layered
                      ? entering
                        ? "ease-out"
                        : "ease-in"
                      : turnEasing(entering),
                    fill: "both",
                  },
                );
            if (!animation) continue;
            if (speed !== 1) animation.playbackRate = speed;
            animations.push({ id, element, animation });
            if (prepare) animation.pause();
          } catch {
            /* Unsupported effects settle along with the remaining group. */
          }
        }
        snapshots.current.clear();
        if (animations.length) {
          if (prepare) {
            // Give the paused, promoted surfaces a paint opportunity, then let
            // the browser drive the wave. There is no per-frame JS animation.
            preparationFrame = window.requestAnimationFrame(() => {
              preparationFrame = window.requestAnimationFrame(() => {
                if (!current || completed) return;
                // A consumer may have cancelled an individual track during preparation.
                for (const { animation } of animations)
                  if (animation.playState !== "idle") animation.play();
              });
            });
          }
          void Promise.allSettled(
            animations.map(({ animation }) => animation.finished),
          ).then(settle);
        } else settle();
      }
      return () => {
        current = false;
        window.cancelAnimationFrame(preparationFrame);
        motion.dispose();
        const next = new Map<string, Keyframe>();
        // Read every live matrix before cancel() invalidates computed styles.
        if (!completed) {
          for (const { id, element } of animations) {
            const displayed = window.getComputedStyle(element);
            next.set(id, {
              opacity: displayed.opacity,
              transform: displayed.transform,
              transformOrigin: displayed.transformOrigin,
            });
          }
        }
        for (const { animation } of animations) animation.cancel();
        snapshots.current = next;
      };
    }, [
      phase,
      finish,
      show,
      props.hidden,
      identities,
      selectedId,
      viewportRef,
      speed,
      duration,
      interval,
      direction,
      mode,
    ]);
    const unavailable = !show || phase === "exited";
    return (
      <div
        {...props}
        ref={root}
        className={["wp-tile-grid wp-tile-sequence", className]
          .filter(Boolean)
          .join(" ")}
        data-state={phase}
        data-mode={typeof mode === "function" ? "start" : mode}
        data-direction={direction}
        hidden={(phase === "exited" && !retainSpace) || props.hidden}
        inert={unavailable || props.inert}
        aria-hidden={unavailable ? true : props["aria-hidden"]}
      >
        {phase !== "exited" || retainSpace
          ? renderItems(
              items.map((item) => (
                <div
                  key={item.id}
                  ref={(element) => {
                    if (element) nodes.current.set(item.id, element);
                    else nodes.current.delete(item.id);
                  }}
                  className="wp-tile-sequence-item"
                  style={item.area ? { gridArea: item.area } : undefined}
                  data-size={item.size ?? "small"}
                >
                  {item.content}
                </div>
              )),
            )
          : null}
        {overlay}
      </div>
    );
  },
);
