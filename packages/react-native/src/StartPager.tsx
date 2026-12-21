import { StartViewport } from "./StartWave.js";
import {
  useMemo,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Animated,
  I18nManager,
  PanResponder,
  Platform,
  View,
  type ViewProps,
  type PanResponderGestureState,
} from "react-native";
import {
  startAxis,
  startDuration,
  startEase,
  startOffset,
  startTarget,
  type StartPage,
} from "./startMotion.generated.js";
import { useTheme } from "./Theme.js";

// Android's timing driver samples at 60 Hz and replays t=0 on the first
// native frame. The finger already supplied that pose. Split the first step
// over those two frames, then follow the shared curve for the rest of the run.
const halfStep = 1000 / 60 / startDuration.release / 2;
const releaseEase = (t: number) => startEase(Math.max(halfStep, t));

export interface StartPagerProps extends Omit<ViewProps, "children"> {
  start: ReactNode;
  apps: ReactNode;
  value: StartPage;
  onValueChange: (page: StartPage) => void;
  disabled?: boolean;
}

/** Finite, controlled Start and All Apps pages. Give each its own vertical ScrollView. */
export function StartPager({
  value,
  onValueChange,
  start,
  apps,
  disabled = false,
  style,
  onLayout,
  ...props
}: StartPagerProps) {
  const viewport = useRef<React.ComponentRef<typeof View>>(null);
  const { reduceMotion } = useTheme();
  const [width, measure] = useState(0);
  const sign = I18nManager.isRTL ? -1 : 1;
  const index = value === "apps" ? 1 : 0;
  const [position] = useState(
    () => new Animated.Value(index, { useNativeDriver: true }),
  );
  const session = useRef<{ from: number; dx: number; lastMove: number } | null>(
    null,
  );
  const [release, settle] = useState(0);
  const releasedTo = useRef<number | null>(null);
  const animating = useRef(false);
  const glide = useCallback(
    (toValue: number, duration: number) => {
      const animation = Animated.timing(position, {
        toValue,
        duration,
        easing:
          Platform.OS === "android" && duration === startDuration.release
            ? releaseEase
            : startEase,
        useNativeDriver: true,
        isInteraction: false,
      });
      animating.current = true;
      animation.start(({ finished }) => {
        if (finished) animating.current = false;
      });
    },
    [position],
  );
  useLayoutEffect(() => () => position.stopAnimation(), [position]);
  const previousWidth = useRef(width);
  const previousIndex = useRef(index);
  const translateX = useMemo(
    () =>
      position.interpolate({
        inputRange: [0, 1],
        outputRange: [0, -sign * width],
      }),
    [position, sign, width],
  );
  useLayoutEffect(() => {
    session.current = null;
    const target = releasedTo.current;
    releasedTo.current = null;
    const changed = previousIndex.current !== index;
    previousIndex.current = index;
    const resize = previousWidth.current !== width;
    previousWidth.current = width;
    if (!width || resize || reduceMotion || disabled) {
      animating.current = false;
      position.setValue(index);
      return;
    }
    // Release already started on the native clock. A controlled owner can
    // reject the change, in which case return to its actual page.
    if (target !== null) {
      if (target !== index) glide(index, startDuration.release);
    } else if (changed) glide(index, startDuration.tap);
  }, [width, reduceMotion, disabled, position, index, release, glide]);

  function move(g: PanResponderGestureState) {
    const current = session.current;
    if (!current) return;
    current.dx = g.dx * sign;
    current.lastMove = Date.now();
    if (!reduceMotion)
      position.setValue(startOffset(current.from, current.dx, width));
  }
  function end(g: PanResponderGestureState, cancel = false) {
    const current = session.current;
    if (!current) return;
    session.current = null;
    const velocity = Date.now() - current.lastMove > 100 ? 0 : g.vx * sign;
    const next = startTarget(index, g.dx * sign, velocity, width);
    // Start before React commits the new page, including its list and live tiles.
    if (!reduceMotion) {
      releasedTo.current = cancel ? index : next;
      glide(releasedTo.current, startDuration.release);
    }
    settle((n) => n + 1);
    if (!cancel && next !== index) onValueChange(next ? "apps" : "start");
  }
  const actions = {
    wants: (g: PanResponderGestureState) =>
      !disabled &&
      g.numberActiveTouches === 1 &&
      startAxis(g.dx, g.dy, width) === "horizontal",
    begin: () => {
      const current = { from: index, dx: 0, lastMove: Date.now() };
      session.current = current;
      if (!reduceMotion && animating.current) {
        animating.current = false;
        position.stopAnimation((p) => {
          if (session.current !== current) return;
          current.from = p;
          position.setValue(startOffset(p, current.dx, width));
        });
      }
    },
    move,
    end,
  };
  const handlers = useRef(actions);
  useLayoutEffect(() => {
    handlers.current = actions;
  });
  const [swipe] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => handlers.current.wants(g),
      onPanResponderGrant: () => handlers.current.begin(),
      onPanResponderMove: (_, g) =>
        g.numberActiveTouches > 1
          ? handlers.current.end(g, true)
          : handlers.current.move(g),
      onPanResponderTerminate: (_, g) => handlers.current.end(g, true),
      onPanResponderRelease: (_, g) => handlers.current.end(g),
    }),
  );
  return (
    <View
      {...props}
      ref={viewport}
      collapsable={false}
      style={[{ flex: 1, overflow: "hidden" }, style]}
      onLayout={(e) => {
        measure(e.nativeEvent.layout.width);
        onLayout?.(e);
      }}
      {...swipe.panHandlers}
    >
      <Animated.View
        style={{
          flex: 1,
          width: "200%",
          alignSelf: "flex-start",
          flexDirection: "row",
          transform: [{ translateX }],
        }}
      >
        {(["start", "apps"] as const).map((page) => (
          <View
            key={page}
            pointerEvents={value === page ? "auto" : "none"}
            accessibilityElementsHidden={value !== page}
            importantForAccessibility={
              value === page ? "auto" : "no-hide-descendants"
            }
            style={{ width: "50%", flexShrink: 0 }}
          >
            {page === "start" ? (
              <StartViewport.Provider value={viewport}>
                {start}
              </StartViewport.Provider>
            ) : (
              apps
            )}
          </View>
        ))}
      </Animated.View>
    </View>
  );
}
