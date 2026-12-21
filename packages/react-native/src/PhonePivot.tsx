import {
  type ReactNode,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Animated, Easing, I18nManager, View } from "react-native";
import { phonePivotTracks } from "./phoneKit.generated.js";
import { PhoneLayer } from "./PhonePage.js";
import { usePanels } from "./usePanels.js";
import { NavigationContext } from "./phoneNavigation.generated.js";
import { usePhoneDrag } from "./usePhoneDrag.js";
import { Pressable } from "./Controls.js";
import { useHeadingMotion } from "./TitleMotion.js";
import { Text } from "./Typography.js";
import { useTheme } from "./Theme.js";
import type { PivotProps } from "./Navigation.js";

// Approximation of the two independent tracks in the Lumia Phone pivot.
// The heading moves immediately. The incoming body becomes visible later.
export function PhonePivot(props: PivotProps) {
  return <PivotTracks {...props} />;
}
export function PivotTracks({
  panorama,
  items,
  value,
  defaultValue,
  onValueChange,
  retainPanels,
  style,
  ...props
}: PivotProps & {
  panorama?: (progress: Animated.AnimatedInterpolation<number>) => ReactNode;
}) {
  const [current, setCurrent] = useState(defaultValue);
  const index = Math.max(
    0,
    items.findIndex((item) => item.id === (value ?? current)),
  );
  const selected = items[index];
  const arrival = useHeadingMotion();
  const { reduceMotion: systemReduced, colors } = useTheme();
  const speed = useContext(NavigationContext)?.speed ?? 1;
  const reduceMotion = systemReduced || speed === 0;
  const [width, measure] = useState(0);
  const widths = useRef(new Map<string, number>());
  const gap = 12;
  const rtl = I18nManager.isRTL ? -1 : 1;
  function select(id: string) {
    if (id === selected?.id) return;
    if (value === undefined) setCurrent(id);
    onValueChange?.(id);
  }
  const { drag, position, swipe } = usePhoneDrag({
    items,
    index,
    width,
    rtl,
    reduceMotion,
    select,
  });
  // Supply the outgoing label and the initial transform in the same commit.
  // Waiting for a layout effect leaves one frame with the wrong tab order.
  const [tap, setTap] = useState(() => ({
    active: selected?.id,
    outgoing: undefined as string | undefined,
    distance: 0,
    progress: new Animated.Value(1),
  }));
  const { progress, outgoing, distance } = tap;
  const instant = !!drag || reduceMotion;
  if (tap.active !== selected?.id || (instant && outgoing !== undefined)) {
    const from = !instant && selected ? tap.active : undefined;
    setTap({
      active: selected?.id,
      outgoing: from,
      distance: from === undefined ? 0 : (widths.current.get(from) ?? 0) + gap,
      progress: new Animated.Value(from === undefined ? 1 : 0),
    });
  }
  useLayoutEffect(() => {
    if (outgoing === undefined) return;
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: phonePivotTracks.duration / (speed || 1),
      easing: Easing.linear,
      useNativeDriver: true,
    });
    let current = true;
    animation.start(({ finished }) => {
      if (current && finished)
        setTap((old) =>
          old.progress === progress ? { ...old, outgoing: undefined } : old,
        );
    });
    return () => {
      current = false;
      animation.stop();
    };
  }, [progress, outgoing, speed]);
  const dragDistance = drag
    ? (widths.current.get(drag.direction === 1 ? drag.from : drag.to) ??
        width / 2) + gap
    : 0;
  // On commit change the origin to the selected tab. Subtracting the same
  // distance from the animation keeps the position continuous and leaves
  // the native transform at identity when the neighbouring tab unmounts.
  const committed = drag && selected?.id === drag.to;
  const relativeDirection = drag
    ? committed
      ? -drag.direction
      : drag.direction
    : 0;
  const motion = useMemo(() => {
    if (drag) {
      const relative = Animated.subtract(
        position,
        committed ? drag.direction : 0,
      );
      return {
        label: Animated.multiply(relative, -rtl * dragDistance),
        body: Animated.multiply(relative, -rtl * width),
        exitPosition: Animated.multiply(
          Animated.subtract(relativeDirection, relative),
          rtl * width,
        ),
        // Dim the portion at the far edge so adjacent lines don't read
        // as a single sentence during a slow drag.
        opacity: relative.interpolate({
          inputRange: [-1, -0.5, 0, 0.5, 1],
          outputRange: [0, 0.5, 1, 0.5, 0],
        }),
        exitOpacity: relative.interpolate({
          inputRange: [-1, -0.5, 0, 0.5, 1],
          outputRange: [1, 0.5, 0, 0.5, 1],
        }),
      };
    }
    return {
      label: progress.interpolate({
        inputRange: phonePivotTracks.label[0],
        outputRange: phonePivotTracks.label[1].map((x) => x * distance * rtl),
      }),
      body: progress.interpolate({
        inputRange: phonePivotTracks.body[0],
        outputRange: phonePivotTracks.body[1].map((x) => x * width * rtl),
      }),
      exitOpacity: progress.interpolate({
        inputRange: phonePivotTracks.exitOpacity[0],
        outputRange: phonePivotTracks.exitOpacity[1],
      }),
      exitPosition: progress.interpolate({
        inputRange: phonePivotTracks.exitPosition[0],
        outputRange: phonePivotTracks.exitPosition[1].map(
          (x) => x * width * rtl,
        ),
      }),
      opacity: progress.interpolate({
        inputRange: phonePivotTracks.opacity[0],
        outputRange: phonePivotTracks.opacity[1],
      }),
    };
  }, [
    progress,
    width,
    distance,
    rtl,
    drag,
    position,
    dragDistance,
    committed,
    relativeDirection,
  ]);
  const ordered = [...items.slice(index), ...items.slice(0, index)];
  const neighborId = drag ? (committed ? drag.from : drag.to) : outgoing;
  const previous = items.find(
    (item) => item.id === neighborId && item.id !== selected.id,
  );
  const panels = usePanels(items, selected, retainPanels, previous);
  if (!selected) return null;
  const leading = drag && relativeDirection === 1 ? undefined : previous;
  // Drive the title, backdrop and tabs from the same gesture. In particular,
  // a cancelled drag must also return the title to its initial position.
  const startIndex = items.findIndex(
    (item) => item.id === (drag?.from ?? outgoing),
  );
  const endIndex = drag
    ? items.findIndex((item) => item.id === drag.to)
    : index;
  const start = (startIndex < 0 ? index : startIndex) / items.length;
  const end = endIndex / items.length;
  const backwards = drag?.direction === -1;
  const header = panorama?.(
    drag
      ? position.interpolate({
          inputRange: backwards ? [-1, 0] : [0, 1],
          outputRange: backwards ? [end, start] : [start, end],
          extrapolate: "clamp",
        })
      : progress.interpolate({
          inputRange: [0, 0.18, 0.46, 1],
          outputRange: [
            start,
            start + (end - start) * 0.63,
            start + (end - start) * 0.906,
            end,
          ],
        }),
  );
  const font = {
    fontSize: panorama ? Math.max(28, width * 0.1) : width ? width * 0.156 : 48,
    fontWeight: "300" as const,
    letterSpacing: -1.5,
  };
  function duplicate(item: typeof selected, start?: number) {
    return (
      <Text
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[
          font,
          start !== undefined && {
            position: "absolute",
            start,
            alignSelf: "center",
          },
          {
            flexShrink: 0,
            color: item.id === selected.id ? colors.foreground : colors.muted,
          },
        ]}
      >
        {item.label}
      </Text>
    );
  }
  return (
    <View {...props} style={[{ overflow: "hidden" }, style]}>
      <View
        {...swipe.panHandlers}
        onLayout={(event) => measure(event.nativeEvent.layout.width)}
      >
        {header}
        <PhoneLayer part="heading">
          <Animated.View
            accessibilityRole="tablist"
            style={{
              flexDirection: "row",
              columnGap: gap,
              opacity: arrival?.opacity,
              transformOrigin: arrival?.origin,
              transform: arrival
                ? [...arrival.transform, { translateX: motion.label }]
                : [{ translateX: motion.label }],
            }}
          >
            {leading && duplicate(leading, -(drag ? dragDistance : distance))}
            {ordered.map((item) => (
              <Pressable
                key={item.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: item.id === selected.id }}
                onLayout={(event) =>
                  widths.current.set(item.id, event.nativeEvent.layout.width)
                }
                onPress={() => select(item.id)}
                style={{ justifyContent: "center", flexShrink: 0 }}
              >
                <Text
                  style={{
                    ...font,
                    color:
                      item.id === selected.id
                        ? colors.foreground
                        : colors.muted,
                  }}
                >
                  {item.label}
                </Text>
              </Pressable>
            ))}
            {relativeDirection === 1 && duplicate(ordered[0])}
          </Animated.View>
        </PhoneLayer>
        <Animated.View
          style={{
            marginTop: width * (panorama ? 0.04 : 0.09),
            opacity: arrival?.body,
          }}
        >
          {panels.map((item) => {
            if (!item) return null;
            const leaving = item.id !== selected.id;
            return (
              <Animated.View
                key={item.id}
                pointerEvents={leaving ? "none" : "auto"}
                accessibilityElementsHidden={leaving}
                importantForAccessibility={
                  leaving ? "no-hide-descendants" : "auto"
                }
                style={[
                  leaving && item !== previous && { display: "none" },
                  leaving && { position: "absolute", start: 0, end: 0 },
                  {
                    opacity: leaving ? motion.exitOpacity : motion.opacity,
                    transform: [
                      {
                        translateX: leaving ? motion.exitPosition : motion.body,
                      },
                    ],
                  },
                ]}
              >
                {panorama ? (
                  item.children
                ) : (
                  <PhoneLayer part="content">{item.children}</PhoneLayer>
                )}
              </Animated.View>
            );
          })}
        </Animated.View>
      </View>
    </View>
  );
}
