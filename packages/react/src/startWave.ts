// Start screen coordinates are relative to the visible viewport, in layout units.
// The 8.1 turn and hold are documented in docs/windows-phone-motion.md.
export const departureMs = 216;
const smoothDelayScale = 0.58;
const departureCurve = [0.45, 0, 0.7, 0.8] as const;
const returnCurve = [0.2, 0.6, 0.3, 1] as const;
export const returnMs = 300;
export const turnAngle = -50;

export interface WaveBounds {
  width: number;
  height: number;
}

interface TileRect extends WaveBounds {
  id: string;
  x: number;
  y: number;
}

export function waveEase(t: number, exponent: number) {
  return Math.expm1(exponent * t) / Math.expm1(exponent);
}

export function planStartWave(
  screen: WaveBounds,
  tiles: readonly TileRect[],
  selectedId?: string,
  entering = false,
  version?: "8.1" | "8.0",
) {
  const { width, height } = screen;
  const smooth = version === undefined;
  const stagger = smooth ? smoothDelayScale : 1;
  const tracks = new Map<
    string,
    { delay: number; originX: number; originY: number }
  >();
  let last = 0;
  for (const { id, x, y, width: w, height: h } of tiles) {
    if (
      !(
        width > 0 &&
        height > 0 &&
        w > 0 &&
        h > 0 &&
        x < width &&
        y < height &&
        x + w > 0 &&
        y + h > 0
      )
    )
      continue;
    const delay =
      145 * (1 - Math.max(y, 0) / height) + 120 * (1 - Math.max(x, 0) / width);
    tracks.set(id, {
      delay: delay * stagger,
      originX: width / 2 - x,
      originY: height / 2 - y,
    });
    if (entering || id !== selectedId) last = Math.max(last, delay * stagger);
  }
  const selected = selectedId != null && tracks.get(selectedId);
  if (selected && !entering) {
    last += 150 * stagger;
    selected.delay = last;
  }
  const classic = version === "8.0";
  const length = classic
    ? entering
      ? 250
      : 167
    : entering
      ? returnMs
      : smooth
        ? departureMs
        : 128;
  return {
    tracks,
    length,
    curve: smooth ? (entering ? returnCurve : departureCurve) : undefined,
    // Alpha reaches one after this fraction of the turn towards rest.
    fade: smooth ? 0.58 : 0.001,
    held: smooth && !entering ? selectedId : undefined,
    angle: classic && entering ? -80 : turnAngle,
    exponent: classic && entering ? 2 : 5,
    camera: (width * 1000) / 480,
    pivot: width * (classic ? 0.8 : entering ? 0.4 : 0.6),
    depth: classic ? 0 : (width * (entering ? 100 : 50)) / 480,
    duration: tracks.size ? last + length : 0,
  };
}
