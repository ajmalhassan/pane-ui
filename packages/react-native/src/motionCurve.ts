import type { Animated } from "react-native";

export type Track = Readonly<Record<number, number>>;

// Keyframes are written as elapsed milliseconds in playback order. A
// return runs the native presence clock from one to zero.
export function motionCurve(
  progress: Animated.Value,
  duration: number,
  returning: boolean,
) {
  return function curve(
    track: Track,
    multiplier = 1,
  ): Animated.AnimatedInterpolation<number> {
    const points = Object.entries(track);
    if (returning) points.reverse();
    return progress.interpolate({
      inputRange: points.map(([ms]) =>
        returning ? 1 - Number(ms) / duration : Number(ms) / duration,
      ),
      outputRange: points.map(([, value]) => value * multiplier),
      extrapolate: "clamp",
    });
  };
}
