import { useState, type ReactNode } from "react";
import { I18nManager, PanResponder, View, type ViewProps } from "react-native";
import { usePanels } from "./usePanels.js";
import { PhonePivot } from "./PhonePivot.js";
import { Text } from "./Typography.js";
import { Pressable } from "./Controls.js";
import { Transition } from "./Motion.js";
import { useTheme } from "./Theme.js";

export interface NavigationItem {
  id: string;
  label: string;
  children: ReactNode;
}
export interface PivotProps extends Omit<ViewProps, "children"> {
  items: readonly NavigationItem[];
  value?: string;
  defaultValue?: string;
  /** Keep visited panels mounted while hidden. Defaults to false. */
  retainPanels?: boolean;
  onValueChange?: (value: string) => void;
}

function Tabs({
  items,
  value,
  defaultValue,
  onValueChange,
  spatial,
  retainPanels,
  style,
  ...props
}: PivotProps & { spatial: boolean }) {
  const [current, setCurrent] = useState(defaultValue ?? items[0]?.id);
  const [width, setWidth] = useState(0);
  const { spacing } = useTheme();
  const index = Math.max(
    0,
    items.findIndex((item) => item.id === (value ?? current)),
  );
  const selected = items[index];
  const panels = usePanels(items, selected, retainPanels);
  function select(id: string) {
    if (id === selected?.id) return;
    if (value === undefined) setCurrent(id);
    onValueChange?.(id);
  }
  if (!selected) return null;
  const step = (dx: number) =>
    items[index - Math.sign(dx) * (I18nManager.isRTL ? -1 : 1)];
  const swipe = spatial
    ? PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          Math.abs(g.dx) > 8 &&
          Math.abs(g.dx) > Math.abs(g.dy) * 1.2 &&
          !!step(g.dx),
        onPanResponderRelease: (_, g) => {
          const fling = Math.abs(g.dx) >= 24 && Math.abs(g.vx) >= 0.45;
          if (!width || (!fling && Math.abs(g.dx) < width * 0.22)) return;
          const next = step(g.dx);
          if (next) select(next.id);
        },
      })
    : null;
  return (
    <View {...props} style={[{ gap: spacing.normal }, style]}>
      <View
        accessibilityRole="tablist"
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          columnGap: spacing.normal,
        }}
      >
        {items.map((item) => {
          const active = item.id === selected.id;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => select(item.id)}
              style={{ justifyContent: "center" }}
            >
              <Text
                variant={spatial ? "metric" : "title"}
                tone={active ? "foreground" : "muted"}
                style={{ textDecorationLine: active ? "underline" : "none" }}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View
        {...swipe?.panHandlers}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      >
        {panels.map(
          (item) =>
            item && (
              <Transition
                key={item.id}
                show={item === selected}
                retainSpace={retainPanels}
                style={item !== selected ? { display: "none" } : undefined}
                appear
                preset={spatial ? "slide" : "fade"}
              >
                {item.children}
              </Transition>
            ),
        )}
      </View>
    </View>
  );
}

export function Pivot({
  variant,
  ...props
}: PivotProps & { variant?: "default" | "phone" }) {
  return variant === "phone" ? (
    <PhonePivot {...props} />
  ) : (
    <Tabs {...props} spatial={false} />
  );
}
export function Panorama(props: PivotProps) {
  return <Tabs {...props} spatial />;
}
