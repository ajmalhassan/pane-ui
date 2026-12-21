import {
  useMemo,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { Animated, Easing, I18nManager } from "react-native";
import { tileMotion } from "./launcherModel.generated.js";
import { useTheme } from "./Theme.js";

export interface TileReflow {
  selected?: string;
  moving?: string;
  position: RefObject<Animated.ValueXY | null>;
}
const easing = Easing.bezier(...tileMotion.easing);

/** Keep the same animated position during pickup, grid changes and release.
 * The inner board track remains independent for Start's departure wave. */
export function Reflow({
  id,
  placement,
  drag,
  speed,
  children,
}: {
  id: string;
  placement: { start: number; top: number; width: number; height: number };
  drag: TileReflow;
  speed: number;
  children: ReactNode;
}) {
  const { reduceMotion } = useTheme();
  const rate = reduceMotion ? 0 : speed;
  const { width, height, top: y } = placement;
  const x = placement.start * (I18nManager.isRTL ? -1 : 1);
  const active = drag.moving === id;
  const dim = drag.selected && drag.selected !== id ? 1 : 0;
  const [position] = useState(() => new Animated.ValueXY({ x, y }));
  const [fade] = useState(() => new Animated.Value(dim));
  const motion = useMemo(
    () => ({
      opacity: fade.interpolate({
        inputRange: [0, 1],
        outputRange: [1, tileMotion.neighborOpacity],
      }),
      transform: [
        ...position.getTranslateTransform(),
        {
          scale: fade.interpolate({
            inputRange: [0, 1],
            outputRange: [1, tileMotion.idleScale],
          }),
        },
      ],
    }),
    [position, fade],
  );
  const last = useRef({
    x,
    y,
    active: false,
    dim,
    moveRate: rate,
    dimRate: rate,
  });
  const handle = drag.position;
  useLayoutEffect(() => {
    const before = last.current;
    const dropped = before.active;
    if (
      !active &&
      before.x === x &&
      before.y === y &&
      !before.active &&
      before.moveRate === rate
    )
      return;
    Object.assign(before, { x, y, active, moveRate: rate });
    if (active) {
      position.stopAnimation();
      handle.current = position;
      return () => {
        if (handle.current === position) handle.current = null;
      };
    }
    if (!(rate > 0)) {
      position.setValue({ x, y });
      return;
    }
    const move = Animated.timing(position, {
      toValue: { x, y },
      duration: (dropped ? tileMotion.settle : tileMotion.reflow) / rate,
      easing,
      useNativeDriver: true,
    });
    move.start();
    return () => move.stop();
  }, [x, y, active, handle, rate, position]);
  useLayoutEffect(() => {
    if (last.current.dim === dim && last.current.dimRate === rate) return;
    last.current.dimRate = rate;
    last.current.dim = dim;
    if (!(rate > 0)) {
      fade.setValue(dim);
      return;
    }
    const pickup = Animated.timing(fade, {
      toValue: dim,
      duration: tileMotion.pickup / rate,
      easing,
      useNativeDriver: true,
    });
    pickup.start();
    return () => pickup.stop();
  }, [dim, fade, rate]);
  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          start: 0,
          top: 0,
          width,
          height,
          zIndex: active ? 2 : drag.selected === id ? 1 : 0,
        },
        motion,
      ]}
    >
      {children}
    </Animated.View>
  );
}
