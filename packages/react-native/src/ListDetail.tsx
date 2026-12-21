import { PhonePart } from "./PhonePage.js";
import { MotionBar } from "./MotionBar.js";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react";
import {
  Animated,
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import {
  useListDetailMotion,
  type ListDetailMotionOptions,
} from "./useListDetailMotion.js";

export interface ListDetailRow {
  accessibilityLabel: string;
  label: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
  preview?: ReactNode;
  /** Section label immediately above this row. */
  section?: ReactNode;
  style?: StyleProp<ViewStyle>;
}
export interface ListDetailBar {
  background?: ReactNode;
  actions: ReactNode;
  style?: StyleProp<ViewStyle>;
}
export interface ListDetailPage {
  title: ReactNode;
  /** Arrives with the body and stays in place as it scrolls. */
  header?: ReactNode;
  body: ReactNode;
  bar?: ListDetailBar;
}
export interface ListDetailProps<T extends { id: string }> {
  width: number;
  height?: number;
  /** Defaults to the Windows Phone command bar proportions. */
  barHeight?: number;
  layout?: ListDetailMotionOptions["layout"];
  style?: StyleProp<ViewStyle>;
  items: readonly T[];
  value?: string | null;
  onValueChange?: (id: string | null) => void;
  appTitle?: ReactNode;
  header?: ReactNode;
  bar?: ListDetailBar;
  /** Clip the title above this point, e.g. below the status area. */
  topInset?: number;
  renderRow: (item: T) => ListDetailRow;
  renderDetail: (item: T, back: () => void) => ListDetailPage;
  renderFooter?: (back: (() => void) | null) => ReactNode;
  handleHardwareBack?: boolean;
}
const hidden = {
  pointerEvents: "none",
  accessibilityElementsHidden: true,
  importantForAccessibility: "no-hide-descendants",
} as const;

type Motion = ReturnType<typeof useListDetailMotion>;

function Row({
  row,
  selected,
  onPress,
  motion,
}: {
  row: ListDetailRow;
  selected: boolean;
  onPress: () => void;
  motion: Motion;
}) {
  const secondary = selected ? motion.preview : motion.list;
  return (
    <>
      {row.section != null && (
        <Animated.View style={motion.list}>{row.section}</Animated.View>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={row.accessibilityLabel}
        onPress={onPress}
        style={[
          { flexDirection: "row", alignItems: "center", minHeight: 48 },
          row.style,
        ]}
      >
        {row.leading != null && (
          <Animated.View style={secondary}>{row.leading}</Animated.View>
        )}
        <View style={{ flex: 1 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Animated.View
              style={[
                { flexShrink: 1 },
                selected ? motion.selected : motion.list,
              ]}
            >
              {row.label}
            </Animated.View>
            {row.trailing != null && (
              <Animated.View style={secondary}>{row.trailing}</Animated.View>
            )}
          </View>
          {row.preview != null && (
            <Animated.View style={secondary}>{row.preview}</Animated.View>
          )}
        </View>
      </Pressable>
    </>
  );
}

/** One native transition clock per list. Keep the list mounted at its scroll
 * position and retain the last selected ID until its exit has finished. */
export function ListDetail<T extends { id: string }>({
  width,
  height = (width * 5) / 3,
  layout,
  barHeight,
  style,
  items,
  value,
  onValueChange,
  appTitle,
  header,
  bar,
  topInset = 0,
  renderRow,
  renderDetail,
  renderFooter,
  handleHardwareBack = true,
}: ListDetailProps<T>) {
  const [local, setLocal] = useState<string | null>(null);
  const id = value === undefined ? local : value;
  const current = items.find((item) => item.id === id);
  const open = current !== undefined;
  const motion = useListDetailMotion({ open, width, layout, barHeight });
  const [last, setLast] = useState(id);
  useLayoutEffect(() => {
    if (open) setLast(id);
    else if (!motion.present) setLast(null);
    if (!open && value === undefined) setLocal(null);
  }, [open, id, motion.present, value]);
  const choose = useCallback(
    (next: string | null) => {
      if (value === undefined) setLocal(next);
      onValueChange?.(next);
    },
    [value, onValueChange],
  );
  const back = useCallback(() => choose(null), [choose]);
  useEffect(() => {
    if (!open || !handleHardwareBack) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      back();
      return true;
    });
    return () => sub.remove();
  }, [open, handleHardwareBack, back]);
  const selected =
    current ??
    (motion.present ? items.find((item) => item.id === last) : undefined);
  const page = selected && renderDetail(selected, back);
  return (
    <View>
      <View style={[{ width, height, overflow: "hidden" }, style]}>
        <View
          style={[StyleSheet.absoluteFill, { paddingTop: topInset }]}
          {...(open && hidden)}
        >
          {appTitle != null && (
            <Animated.View style={motion.list}>
              <PhonePart part="title">{appTitle}</PhonePart>
            </Animated.View>
          )}
          {header != null && (
            <Animated.View style={motion.list}>
              <PhonePart part="heading">{header}</PhonePart>
            </Animated.View>
          )}
          <ScrollView
            nestedScrollEnabled
            style={{ flex: 1 }}
            showsVerticalScrollIndicator={false}
          >
            {items.map((item) => (
              <PhonePart key={item.id} itemId={item.id}>
                <Row
                  row={renderRow(item)}
                  selected={item.id === selected?.id}
                  onPress={() => choose(item.id)}
                  motion={motion}
                />
              </PhonePart>
            ))}
          </ScrollView>
          <MotionBar
            bar={bar}
            height={motion.barHeight}
            shift={motion.listBar}
            actions={motion.listActions}
          />
        </View>
        {page && (
          <View
            key={selected?.id}
            style={StyleSheet.absoluteFill}
            {...(!open && hidden)}
          >
            <View style={{ flex: 1, marginTop: topInset, overflow: "hidden" }}>
              <Animated.View style={motion.detailTitle}>
                {page.title}
              </Animated.View>
              <Animated.View style={[{ flex: 1 }, motion.detail]}>
                {page.header}
                <ScrollView
                  nestedScrollEnabled
                  style={{ flex: 1 }}
                  contentContainerStyle={{ flexGrow: 1 }}
                  showsVerticalScrollIndicator={false}
                >
                  {page.body}
                </ScrollView>
              </Animated.View>
            </View>
            <MotionBar
              bar={page.bar}
              height={motion.barHeight}
              shift={motion.detailBar}
              actions={motion.detailActions}
            />
          </View>
        )}
      </View>
      {renderFooter?.(open ? back : null)}
    </View>
  );
}
