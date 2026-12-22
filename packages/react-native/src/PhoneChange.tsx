import {
  type RefObject,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  AccessibilityInfo,
  type HostInstance,
  Animated,
  Easing,
  I18nManager,
  type ViewProps,
} from "react-native";
import { PhoneScroll, revealInPhone } from "./PhoneScroll.js";
import { NavigationContext } from "./phoneNavigation.generated.js";
import { useTheme } from "./Theme.js";
import {
  phoneChangeMotion,
  type PhoneChangeOptions,
} from "./phoneKit.generated.js";

export function PhoneChange({
  value,
  announcement,
  reveal,
  focusRef,
  effect,
  appear,
  style,
  ...props
}: PhoneChangeOptions &
  ViewProps & { focusRef?: RefObject<HostInstance | null> }) {
  const { reduceMotion } = useTheme();
  const nav = useContext(NavigationContext);
  const speed = nav?.speed ?? 1;
  const active = nav?.active ?? true;
  const body = useContext(PhoneScroll);
  const target = useRef<React.ComponentRef<typeof Animated.View>>(null);
  const last = useRef(value);
  useEffect(() => {
    const changed = last.current !== value;
    last.current = value;
    if (!changed || !active) return;
    if (reveal) revealInPhone(body, target.current, "end");
    if (focusRef?.current)
      AccessibilityInfo.sendAccessibilityEvent(focusRef.current, "focus");
    if (announcement) AccessibilityInfo.announceForAccessibility(announcement);
  }, [active, value, focusRef, announcement, reveal, body]);
  const previous = useRef(appear ? undefined : value);
  const [progress] = useState(() => new Animated.Value(1));
  const [change, setChange] = useState({ value, back: false });
  if (value !== change.value) setChange({ value, back: value < change.value });
  const { x, y, opacity, duration } = phoneChangeMotion(effect, change.back);
  useLayoutEffect(() => {
    const from = previous.current;
    previous.current = value;
    if (
      reduceMotion ||
      from === value ||
      !(speed > 0 && Number.isFinite(speed))
    ) {
      progress.setValue(1);
      return;
    }
    progress.setValue(0);
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: duration / speed,
      easing: Easing.bezier(0.15, 0.7, 0.25, 1),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [value, reduceMotion, speed, duration, progress]);
  const curve = (a: number, b = 0) =>
    progress.interpolate({ inputRange: [0, 1], outputRange: [a, b] });
  return (
    <Animated.View
      ref={target}
      {...props}
      style={[
        style,
        {
          opacity: curve(opacity, 1),
          transform: [
            { translateX: curve(I18nManager.isRTL ? -x : x) },
            { translateY: curve(y) },
          ],
        },
      ]}
    />
  );
}
