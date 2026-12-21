"use client";
import { useRef, type ReactNode } from "react";
import {
  usePresence,
  useBrowserLayoutEffect,
  watchMotion,
} from "./usePresence.js";
import { usePhoneModal } from "./phoneNavigation.js";
import { enter, exit } from "./galleryTracks.js";

type Points = Readonly<Record<number, number>>;
function frames(points: Points, ms: number, opacity = false) {
  const keys = Object.keys(points).map(Number);
  // Specify both ends so the underlying style never fills the holds.
  return [0, ...keys.filter((t) => t > 0 && t < ms), ms].map((t) => {
    const v = points[t] ?? points[t === 0 ? keys[0] : keys[keys.length - 1]];
    return {
      offset: t / ms,
      ...(opacity
        ? { opacity: v }
        : { transform: "translateY(" + (v * 100) / 350 + "%)" }),
    };
  });
}

/** Keep the source grid painted and stationary beneath the reveal. */
export function PhotoSurface({
  open,
  dismiss,
  restore,
  children,
  photo,
  speed = 1,
}: {
  open: boolean;
  dismiss: () => void;
  restore: () => void;
  children: ReactNode;
  photo: ReactNode;
  speed?: number;
}) {
  const [phase, finish] = usePresence(open, false, undefined, restore);
  const present = phase !== "exited";
  const mask = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const interrupted = useRef<number | null>(null);
  usePhoneModal(present, dismiss);
  useBrowserLayoutEffect(() => {
    if (phase !== "entering" && phase !== "exiting") return;
    const image = view.current,
      cover = mask.current;
    if (open) image?.focus({ preventScroll: true });
    let live = true,
      done = false;
    const settle = () => {
      if (live && !done) {
        done = true;
        interrupted.current = null;
        finish(open);
      }
    };
    const motion = watchMotion(settle);
    const reverse = !open && interrupted.current != null;
    const track = open || reverse ? enter : exit;
    const animations: Animation[] = [];
    if (
      !image?.animate ||
      !cover ||
      motion.skip ||
      !(speed > 0 && Number.isFinite(speed))
    )
      settle();
    else {
      const options = {
        duration: track.duration / speed,
        fill: "both" as const,
      };
      try {
        animations.push(
          cover.animate(frames(track.mask, track.duration), options),
        );
        animations.push(
          image.animate(frames(track.drop, track.duration), options),
        );
        animations.push(
          image.animate(frames(track.photo, track.duration, true), options),
        );
        if (reverse)
          for (const a of animations) {
            a.currentTime = interrupted.current;
            a.reverse();
          }
        void Promise.all(
          animations.map((a) => a.finished.catch(() => undefined)),
        ).then(settle);
      } catch {
        settle();
      }
    }
    return () => {
      live = false;
      motion.dispose();
      if (!done && open && animations.length)
        interrupted.current = Number(animations[0].currentTime);
      for (const a of animations) a.cancel();
    };
  }, [open, phase, finish, speed]);
  return (
    <>
      <div className="wp-phone-photos" inert={present} aria-hidden={present}>
        {children}
      </div>
      {present && (
        <div className="wp-phone-viewer">
          <div ref={mask} data-photo-mask="" aria-hidden="true" />
          <div ref={view} data-photo-view="" tabIndex={-1}>
            {photo}
          </div>
        </div>
      )}
    </>
  );
}
