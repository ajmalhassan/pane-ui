import { Animated } from "react-native";
import type { ListDetailBar } from "./ListDetail.js";
type Shift = {
  transform: { translateY: Animated.AnimatedInterpolation<number> }[];
};

export function MotionBar({
  bar,
  height,
  shift,
  actions,
}: {
  bar?: ListDetailBar;
  height: number;
  shift: Shift;
  actions?: Shift;
}) {
  if (!bar) return null;
  return (
    <Animated.View style={[bar.style, { height }, shift]}>
      {bar.background}
      <Animated.View style={[{ flex: 1 }, actions]}>
        {bar.actions}
      </Animated.View>
    </Animated.View>
  );
}
