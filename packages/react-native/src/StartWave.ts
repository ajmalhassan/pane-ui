import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type Context,
  type ComponentRef,
  type RefObject,
} from "react";
import { Animated, Easing, Dimensions, type View } from "react-native";
import { waveEase, type planStartWave } from "./startWave.generated.js";

type Surface = ComponentRef<typeof View>;
type Viewport = RefObject<Surface | null> | null;
export const StartViewport: Context<Viewport> = createContext<Viewport>(null);

function measure(
  board: Surface | null,
  viewport: Surface | null,
  width: number,
  height: number,
) {
  const rect = board?.getBoundingClientRect?.();
  if (!rect?.width) return { x: 0, y: 0, width, height };
  const screen = viewport?.getBoundingClientRect?.() ?? {
    x: 0,
    y: 0,
    ...Dimensions.get("window"),
  };
  return {
    x: rect.x - screen.x,
    y: rect.y - screen.y,
    width: screen.width,
    height: screen.height,
  };
}

// Capture the scrolled board once, before the host hands its ScrollView to
// the detail. On Back the original scroll position isn't restored until handoff.
export function useStartBounds(
  enabled: boolean,
  show: boolean,
  width: number,
  height: number,
  selected?: string,
) {
  const ref: RefObject<Surface | null> = useRef<Surface>(null);
  const viewport = useContext(StartViewport);
  const [snapshot, setSnapshot] = useState<
    | (ReturnType<typeof measure> & { selected?: string; returning: boolean })
    | null
  >(null);
  const [armed, arm] = useState(show);
  const preparing = enabled && !show && !snapshot && armed;
  useLayoutEffect(() => {
    if (preparing) {
      setSnapshot({
        ...measure(ref.current, viewport?.current ?? null, width, height),
        selected,
        returning: false,
      });
    }
    if (!enabled && snapshot) setSnapshot(null);
    if (enabled && show && !armed) arm(true);
  }, [
    enabled,
    show,
    snapshot,
    viewport,
    width,
    height,
    selected,
    preparing,
    armed,
  ]);
  return {
    ref: ref as RefObject<Surface | null>,
    snapshot: enabled ? snapshot : null,
    preparing,
    // A new tile may have moved the board before its return wave.
    reposition: (screenY: number) => {
      const y = screenY - (viewport?.current?.getBoundingClientRect?.().y ?? 0);
      setSnapshot((prev) =>
        prev?.returning && prev.y !== y ? { ...prev, y } : prev,
      );
    },
    entered: () => setSnapshot(null),
    exited: () => setSnapshot((prev) => prev && { ...prev, returning: true }),
  };
}

export function startStyle(
  progress: Animated.Value,
  wave: ReturnType<typeof planStartWave>,
  id: string,
  returning: boolean,
) {
  const track = wave.tracks.get(id);
  if (!track) return { opacity: 0 };
  const { camera, pivot, depth, duration } = wave;
  const length = wave.length;
  const start = returning ? track.delay : duration - track.delay - length;
  const time = (t: number) => (start + length * t) / duration;
  // RN transforms have no translateZ. For a flat face, fold its Z displacement
  // into the camera distance and magnification about the common screen center.
  const curve = wave.curve;
  const ease = curve
    ? Easing.bezier(curve[0], curve[1], curve[2], curve[3])
    : null;
  const frames = Array.from({ length: 33 }, (_, i) => {
    const t = i / 32;
    // The native graph runs towards zero on exit. Use the same easing
    // and alpha stop as the browser, sampled once before playback.
    const travel = ease
      ? returning
        ? 1 - ease(t)
        : ease(1 - t)
      : waveEase(1 - t, wave.exponent);
    const floor = wave.held === id ? 0.28 : 0;
    const opacity = floor + (1 - floor) * Math.min(1, (1 - travel) / wave.fade);
    const angle = wave.angle * travel;
    const radians = (angle * Math.PI) / 180;
    const c = Math.cos(radians) - 1,
      s = Math.sin(radians);
    const distance = camera + pivot * s - depth * c;
    return {
      opacity,
      input: time(t),
      angle: angle + "deg",
      dx: pivot * c + depth * s,
      distance,
      scale: camera / distance,
    };
  });
  const range = {
    inputRange: frames.map((f) => f.input),
    extrapolate: "clamp" as const,
  };
  return {
    opacity: wave.curve
      ? progress.interpolate({
          ...range,
          outputRange: frames.map((f) => f.opacity),
        })
      : progress.interpolate({
          inputRange: [time(0), time(0.001)],
          outputRange: [0, 1],
          extrapolate: "clamp",
        }),
    transformOrigin: [track.originX, track.originY, 0],
    transform: [
      {
        scale: progress.interpolate({
          ...range,
          outputRange: frames.map((f) => f.scale),
        }),
      },
      {
        perspective: progress.interpolate({
          ...range,
          outputRange: frames.map((f) => f.distance),
        }),
      },
      {
        translateX: progress.interpolate({
          ...range,
          outputRange: frames.map((f) => f.dx),
        }),
      },
      {
        rotateY: progress.interpolate({
          ...range,
          outputRange: frames.map((f) => f.angle),
        }),
      },
    ],
  };
}
