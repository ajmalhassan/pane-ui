"use client";
import { useEffect, useRef } from "react";
import { useTileActivity } from "./useTileActivity.js";
import { liveTrack, liveRest, type LiveFaceProps } from "./liveTracks.js";
export {
  liveTrack,
  type LiveMotion,
  type LiveFaceProps,
} from "./liveTracks.js";

export function LiveFace({
  front,
  back,
  active = true,
  motion = "turn",
  axis = "x",
  hold,
  delay = 0,
}: LiveFaceProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const { motionAllowed, reduced } = useTileActivity(ref);
  const clock = useRef({
    tracks: [] as Animation[],
    reversed: false,
    first: true,
  });
  useEffect(() => {
    const state = clock.current;
    const root = ref.current;
    return () => {
      state.tracks.forEach((a) => a.cancel());
      state.tracks = [];
      state.first = true;
      state.reversed = false;
      if (root)
        Array.from(root.children).forEach((face, i) => {
          (face as HTMLElement).style.opacity = String(1 - i);
        });
    };
  }, [motion, axis, hold, delay, reduced]);
  useEffect(() => {
    const root = ref.current;
    if (!root || !root.animate || !motionAllowed || !active) return;
    const faces = Array.from(root.children) as HTMLElement[];
    const state = clock.current;
    const rest = liveRest(motion, hold);
    let timer: ReturnType<typeof setTimeout>;
    // A constant keyframe still ticks the WebView compositor. Attach animations
    // only during a turn, leaving two ordinary static layers during the hold.
    function finish() {
      state.reversed = !state.reversed;
      faces.forEach((face, i) => {
        face.style.opacity = String(Number(i === Number(state.reversed)));
      });
      state.tracks.forEach((a) => a.cancel());
      state.tracks = [];
      timer = setTimeout(turn, rest);
    }
    function turn() {
      state.first = false;
      const { duration, samples } = liveTrack(motion);
      state.tracks = faces.map((face, i) => {
        const arriving = i !== Number(state.reversed);
        return face.animate(
          samples.map(({ time, incoming, front, back }) => {
            const value = arriving ? back : front;
            return {
              offset: time / duration,
              opacity: motion === "pan" ? 1 : Number(arriving === incoming),
              transform:
                motion === "pan"
                  ? "translateY(" + value * 100 + "%)"
                  : "perspective(" +
                    (motion === "cell" ? 300 : 800) +
                    "px) rotate" +
                    (axis === "x" ? "X(" : "Y(") +
                    (axis === "x" ? value : -value) +
                    "deg)",
            };
          }),
          { duration, fill: "both" },
        );
      });
      state.tracks[0].onfinish = finish;
    }
    if (state.tracks.length) {
      state.tracks[0].onfinish = finish;
      if (state.tracks[0].playState === "finished") finish();
      else state.tracks.forEach((a) => a.play());
    } else
      timer = setTimeout(
        turn,
        rest + (state.first && Number.isFinite(delay) ? Math.max(0, delay) : 0),
      );
    return () => {
      clearTimeout(timer);
      state.tracks.forEach((a) => {
        a.onfinish = null;
        a.pause();
      });
    };
  }, [active, motionAllowed, axis, motion, hold, delay]);
  return (
    <span
      aria-hidden="true"
      data-live-face={motion}
      ref={ref}
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        pointerEvents: "none",
      }}
    >
      {[front, back].map((face, i) => (
        <span
          key={i}
          style={{
            position: "absolute",
            inset: 0,
            display: "grid",
            placeItems: "center",
            opacity: 1 - i,
          }}
        >
          {face}
        </span>
      ))}
    </span>
  );
}
