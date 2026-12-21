import { useEffect, useMemo, useState, useRef } from "react";
import { Animated, AppState, Easing, View, StyleSheet } from "react-native";
import { useTheme } from "./Theme.js";
import { liveCycle, type LiveFaceProps } from "./liveTracks.generated.js";
export {
  liveTrack,
  type LiveMotion,
  type LiveFaceProps,
} from "./liveTracks.generated.js";

export function LiveFace({
  front,
  back,
  motion = "turn",
  axis = "x",
  active = true,
  hold,
  delay = 0,
}: LiveFaceProps) {
  const { reduceMotion } = useTheme();
  const [app, foreground] = useState(AppState.currentState);
  const [height, measure] = useState(0);
  const [phase] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const sub = AppState.addEventListener("change", foreground);
    return () => sub.remove();
  }, []);
  const playing =
    active &&
    !reduceMotion &&
    app === "active" &&
    (motion !== "pan" || height > 0);
  const cycle = useMemo(
    () => (reduceMotion ? null : liveCycle(motion, hold)),
    [reduceMotion, motion, hold],
  );
  const position = useRef(0);
  useEffect(() => {
    position.current = 0;
    phase.setValue(0);
  }, [cycle, phase]);
  // The native driver only runs while a face is in flight. During a hold there
  // is no animated frame loop. Pause leaves the current pose intact.
  useEffect(() => {
    if (!cycle || !playing) return;
    let stopped = false;
    let id: ReturnType<typeof setTimeout>;
    function schedule(first: boolean) {
      if (stopped || !cycle) return;
      const { rest, duration, length } = cycle;
      const target = position.current < 0.5 ? 0.5 : 1;
      const from = target - duration / length;
      const remaining = Math.min(
        duration,
        (target - position.current) * length,
      );
      const wait =
        position.current > from
          ? 0
          : rest + (first && Number.isFinite(delay) ? Math.max(0, delay) : 0);
      id = setTimeout(() => {
        phase.setValue(Math.max(from, position.current));
        Animated.timing(phase, {
          toValue: target,
          duration: remaining,
          easing: Easing.linear,
          useNativeDriver: true,
          isInteraction: false,
        }).start(({ finished }) => {
          if (!finished || stopped) return;
          position.current = target === 1 ? 0 : target;
          schedule(false);
        });
      }, wait);
    }
    schedule(true);
    const cursor = position;
    return () => {
      stopped = true;
      clearTimeout(id);
      phase.stopAnimation((value) => {
        cursor.current = value >= 1 ? 0 : value;
      });
    };
  }, [cycle, playing, phase, delay]);
  const styles = useMemo(
    () =>
      cycle &&
      [0, 1].map((i) => {
        const inputRange = cycle.frames.map((f) => f.offset);
        const transform = cycle.frames.map((f) => f.values[i]);
        const angle = () =>
          phase.interpolate({
            inputRange,
            outputRange: transform.map(
              (n) => ((axis === "y" ? -1 : 1) * n).toFixed(5) + "deg",
            ),
          });
        return {
          opacity: phase.interpolate({
            inputRange,
            outputRange: cycle.frames.map((f) => f.opacity[i]),
          }),
          transform:
            motion === "pan"
              ? [
                  {
                    translateY: phase.interpolate({
                      inputRange,
                      outputRange: transform.map((y) => y * height),
                    }),
                  },
                ]
              : [
                  { perspective: motion === "cell" ? 300 : 800 },
                  axis === "x" ? { rotateX: angle() } : { rotateY: angle() },
                ],
        };
      }),
    [cycle, phase, motion, height, axis],
  );
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      onLayout={(e) => measure(e.nativeEvent.layout.height)}
      style={[StyleSheet.absoluteFill, { overflow: "hidden" }]}
    >
      {[front, back].map((face, i) => (
        <Animated.View
          key={i}
          style={[
            StyleSheet.absoluteFill,
            { alignItems: "center", justifyContent: "center" },
            styles?.[i] ?? { opacity: 1 - i },
          ]}
        >
          {face}
        </Animated.View>
      ))}
    </View>
  );
}
