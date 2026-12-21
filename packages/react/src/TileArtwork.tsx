"use client";
import {
  useState,
  useMemo,
  useRef,
  Children,
  type CSSProperties,
  type ReactNode,
} from "react";
import { useTileActivity } from "./useTileActivity.js";
import { phoneTurn, phoneTurnMs } from "./phoneFlip.js";

// Encode both turns and all holds in a single compositor animation.
// A multiple of three samples the edge exactly.
function phoneCurve(seconds: number) {
  const span = phoneTurnMs / (10 * seconds);
  const turn = (start: number, face: number) => {
    const stops = [face + " " + start + "%"];
    for (let i = 1; i < 48; i++)
      stops.push((face + phoneTurn(i / 48) / 2).toFixed(5));
    return [...stops, face + 0.5 + " " + (start + span) + "%"];
  };
  return `wp-phone-flip linear(0,${turn(32, 0)},${turn(76, 0.5)},1)`;
}

export interface FlipArtworkProps {
  /** Phone turns take 750 ms regardless of the cycle length. */
  motion?: "standard" | "phone";
  front: ReactNode;
  back: ReactNode;
  /** Seconds before the first cycle. */
  delay?: number;
  /** Seconds per full cycle. */
  duration?: number;
}

/** Decorative faces only. The enclosing tile keeps a single, stable action. */
export function FlipArtwork({
  front,
  back,
  delay = 0,
  duration = 12,
  motion = "standard",
}: FlipArtworkProps) {
  const cycle = Number.isFinite(duration) && duration > 0 ? duration : 12;
  const seconds = motion === "phone" ? Math.max(3, cycle) : cycle;
  const curve = useMemo(
    () => (motion === "phone" ? phoneCurve(seconds) : undefined),
    [motion, seconds],
  );
  return (
    <span className="wp-flip-scene" data-flip-artwork aria-hidden="true">
      <span
        className="wp-flip-rotor"
        style={
          {
            "--wp-flip": curve,
            "--wp-flip-delay": `${Number.isFinite(delay) ? delay : 0}s`,
            "--wp-flip-duration": `${seconds}s`,
          } as CSSProperties
        }
      >
        <span className="wp-flip-front">{front}</span>
        <span className="wp-flip-back">{back}</span>
      </span>
    </span>
  );
}

/** Pause ownership spans the entire composition, including independently phased cells. */
export interface TileMotionProps {
  children: ReactNode;
  className?: string;
  labels?: { pause?: ReactNode; resume?: ReactNode; reduced?: ReactNode };
}
export function TileMotion({ children, className, labels }: TileMotionProps) {
  const [paused, setPaused] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { motionAllowed, reduced } = useTileActivity(ref);
  return (
    <div
      className={className}
      ref={ref}
      data-tile-motion
      data-paused={paused || !motionAllowed}
    >
      {children}
      <button
        className="wp-flip-toggle"
        type="button"
        disabled={reduced}
        onClick={() => setPaused(!paused)}
      >
        {reduced
          ? labels?.reduced ?? "Reduced motion is on"
          : paused
            ? labels?.resume ?? "Resume tile flips"
            : labels?.pause ?? "Pause tile flips"}
      </button>
    </div>
  );
}

export interface TileMosaicProps {
  children: ReactNode;
  className?: string;
  columns?: number;
}
/** A decorative grid, with equal tracks even for images with intrinsic sizes. */
export function TileMosaic({
  children,
  className = "",
  columns = 3,
}: TileMosaicProps) {
  const count = Number.isInteger(columns) && columns > 0 ? columns : 3;
  return (
    <span
      aria-hidden="true"
      className={`wp-tile-mosaic ${className}`}
      style={{
        gridTemplateColumns: `repeat(${count},minmax(0,1fr))`,
        gridTemplateRows: `repeat(${Math.max(1, Math.ceil(Children.toArray(children).length / count))},minmax(0,1fr))`,
      }}
    >
      {children}
    </span>
  );
}
