import type { ReactNode } from "react";
/** Face angles in degrees, or offsets in tile heights for the photo pan.
 * See docs/windows-phone-motion.md for playback and interruption checks. */
export type LiveMotion = "turn" | "bounce" | "windup" | "cell" | "pan";
export interface LiveFaceProps {
  front: ReactNode;
  back: ReactNode;
  motion?: LiveMotion;
  active?: boolean;
  axis?: "x" | "y";
  /** Rest between turns, in milliseconds. */
  hold?: number;
  /** Additional wait before starting the first cycle. */
  delay?: number;
}

const rise = (t: number, base = 10) =>
  t <= 0 ? 0 : t >= 1 ? 1 : Math.expm1(Math.log(base) * t) / (base - 1);
const fall = (t: number, base: number) => 1 - rise(1 - t, base);
const smooth = (t: number) =>
  t < 0.5 ? rise(2 * t) / 2 : 1 - rise(2 - 2 * t) / 2;
// Invert the x component of the (.45,0,.2,1) photo timing curve.
function pan(t: number) {
  if (t === 0 || t === 1) return t;
  let lo = 0,
    hi = 1;
  for (let i = 0; i < 18; i++) {
    const u = (lo + hi) / 2;
    if (u * (1.35 + u * (-2.1 + 1.75 * u)) < t) lo = u;
    else hi = u;
  }
  return lo * lo * (3 - 2 * lo);
}
function sample(kind: LiveMotion, t: number) {
  switch (kind) {
    case "turn":
      return [90 * rise(t / 250), -90 * rise((750 - t) / 500, 150)];
    case "bounce": {
      const angle = 215 * fall(t / 183, 10);
      return [
        angle,
        t <= 183
          ? angle - 180
          : t <= 417
            ? 35 - 41 * smooth((t - 183) / 234)
            : -6 + 6 * smooth((t - 417) / 208),
      ];
    }
    case "windup": {
      const angle = -30 * smooth(t / 125) + 230 * smooth((t - 125) / 167);
      return [
        angle,
        t <= 292 ? angle - 180 : 20 - 20 * smooth((t - 292) / 166),
      ];
    }
    case "cell":
      return [90 * fall(t / 137, 1.99), -180 * rise(1 - t / 1000, 150)];
    case "pan": {
      const delta = pan(t / 1200);
      return [-delta, 1 - delta];
    }
  }
}
export function liveTrack(kind: LiveMotion) {
  const [duration, swap, ...keys] = {
    turn: [750, 250],
    bounce: [625, 40, 183, 417],
    windup: [458, 209, 125, 292],
    cell: [1000, 120, 137],
    pan: [1200, 600],
  }[kind];
  const times = new Set([0, swap - 0.01, swap, duration, ...keys]);
  // End both sampling grids at the face swap. Using a grid that spans it
  // can miss a large portion of the fastest 40 ms departure.
  for (const [from, to] of [
    [0, swap],
    [swap, duration],
  ]) {
    const steps = Math.ceil((to - from) / 8);
    for (let i = 1; i < steps; i++) times.add(from + ((to - from) * i) / steps);
  }
  return {
    duration,
    samples: [...times]
      .sort((a, b) => a - b)
      .map((time) => {
        const [front, back] = sample(kind, time);
        return { time, front, back, incoming: time >= swap };
      }),
  };
}
/** Two forward turns. Each face takes a turn as the outgoing face. */
export function liveCycle(motion: LiveMotion, hold?: number) {
  const { duration, samples } = liveTrack(motion);
  const rest = liveRest(motion, hold);
  const length = 2 * (rest + duration);
  const frames = [false, true].flatMap((reverse) =>
    samples.map(({ time, front, back, incoming }) => {
      const values = [front, back];
      const opacity =
        motion === "pan" ? [1, 1] : [Number(!incoming), Number(incoming)];
      if (reverse) {
        values.reverse();
        opacity.reverse();
      }
      return {
        offset: ((reverse ? length / 2 : 0) + rest + time) / length,
        values,
        opacity,
      };
    }),
  );
  // Reset the hidden pan layer before it moves back into view.
  if (motion === "pan")
    frames.splice(samples.length, 0, {
      ...frames[samples.length],
      offset: 0.50001,
    });
  frames.unshift({ ...frames[0], offset: 0 });
  return { length, frames, rest, duration };
}

export function liveRest(motion: LiveMotion, hold?: number) {
  return Number.isFinite(hold)
    ? Math.max(100, hold!)
    : motion === "pan"
      ? 4800
      : motion === "cell"
        ? 3400
        : 7400;
}
