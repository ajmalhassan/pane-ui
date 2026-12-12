"use client";
import {
  useState,
  useRef,
  Children,
  type CSSProperties,
  type ReactNode,
} from "react";
import { useTileActivity } from "./useTileActivity.js";

export interface FlipArtworkProps {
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
}: FlipArtworkProps) {
  const seconds = Number.isFinite(duration) && duration > 0 ? duration : 12;
  return (
    <span className="wp-flip-scene" data-flip-artwork aria-hidden="true">
      <span
        className="wp-flip-rotor"
        style={
          {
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
