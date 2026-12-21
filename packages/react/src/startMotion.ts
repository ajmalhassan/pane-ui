// Measure displacement in page widths. MetroWeb uses a 480-unit logical screen.
// Keep these rules independent from the wrapping, multi-section phone pivot.
export type StartPage = "start" | "apps";
// The arrow press in the Lumia 625 recording has a longer tail than a
// finger release. See docs/windows-phone-motion.md.
export const startDuration = { tap: 750, release: 350 } as const;
export function startEase(t: number) {
  return (1 - Math.exp(-6 * t)) / (1 - Math.exp(-6));
}

export function startAxis(dx: number, dy: number, width: number) {
  if (width <= 0 || Math.max(Math.abs(dx), Math.abs(dy)) <= (14 * width) / 480)
    return "pending";
  return Math.abs(dx) > Math.abs(dy) ? "horizontal" : "vertical";
}

export function startOffset(from: number, dx: number, width: number) {
  if (width <= 0) return from;
  const raw = from - dx / width;
  const edge = Math.max(0, Math.min(1, raw));
  return edge + (raw - edge) / 3;
}

// Velocity is in viewport units per ms, positive toward the starting edge.
// An intentional reversal at release wins over distance.
export function startTarget(
  index: number,
  dx: number,
  vx: number,
  width: number,
) {
  if (width <= 0) return index;
  const direction = index === 0 ? -1 : 1;
  const speed = (direction * vx * 480) / width;
  const travel = (direction * dx) / width;
  return speed >= -0.45 &&
    (travel > 0.25 || (travel > 14 / 480 && speed > 0.45))
    ? 1 - index
    : index;
}
