import { useEffect, useState, type ReactNode } from "react";
import {
  AppState,
  View,
  type ViewProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useTheme } from "./Theme.js";
import { Pressable, type PressableProps } from "./Controls.js";
import { OnAccent, Text } from "./Typography.js";
import { Transition } from "./Motion.js";
import { TileCaption } from "./TitleMotion.js";
import { tokens } from "./tokens.generated.js";

export interface TileProps
  extends Pick<
    PressableProps,
    | "ref"
    | "onPress"
    | "onLongPress"
    | "disabled"
    | "accessibilityState"
    | "accessibilityLabel"
    | "accessibilityHint"
    | "accessibilityRole"
    | "accessibilityValue"
    | "accessible"
    | "testID"
    | "onLayout"
  > {
  label: string;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  accent?: "accent" | "subtle";
}
export function Tile({
  label,
  children,
  accent = "accent",
  style,
  ...props
}: TileProps) {
  const { colors } = useTheme();
  const filled = accent === "accent";
  const content = (
    <OnAccent.Provider value={filled}>
      <View style={{ flexGrow: 1, justifyContent: "center" }}>{children}</View>
      <TileCaption variant="caption" tone={filled ? "onAccent" : "foreground"}>
        {label}
      </TileCaption>
    </OnAccent.Provider>
  );
  const frame: ViewStyle = {
    flexGrow: 1,
    minHeight: 120,
    paddingHorizontal: tokens.labelInline,
    paddingTop: 12,
    paddingBottom: tokens.labelBottom,
    gap: tokens.spacing.tight,
    backgroundColor: filled ? colors.accent : colors.surface,
  };
  if (props.onPress || props.onLongPress)
    return (
      <Pressable {...props} style={[frame, style]}>
        {content}
      </Pressable>
    );
  const { onPress, onLongPress, disabled, ...viewProps } = props;
  return (
    <View {...viewProps} style={[frame, style]}>
      {content}
    </View>
  );
}

export interface RevealTileProps
  extends Omit<TileProps, "children" | "onPress"> {
  front: ReactNode;
  back: ReactNode;
  revealed?: boolean;
  defaultRevealed?: boolean;
  onRevealedChange?: (next: boolean) => void;
}
export function RevealTile({
  front,
  back,
  revealed,
  defaultRevealed = false,
  onRevealedChange,
  accessibilityState,
  ...props
}: RevealTileProps) {
  const [internal, setInternal] = useState(defaultRevealed);
  const open = revealed ?? internal;
  return (
    <Tile
      {...props}
      accessibilityState={{ ...accessibilityState, expanded: open }}
      onPress={() => {
        if (revealed === undefined) setInternal(!open);
        onRevealedChange?.(!open);
      }}
    >
      <Transition
        key={String(open)}
        show
        appear
        preset="continuum"
        duration={tokens.stateDuration}
      >
        {open ? back : front}
      </Transition>
    </Tile>
  );
}

const defaultLabels = {
  pause: "pause",
  resume: "resume",
  paused: "Paused",
  playing: "Playing",
  pauseHint: "Pause updates",
  resumeHint: "Resume updates",
};
export interface LiveTileProps
  extends Omit<
    TileProps,
    "children" | "onPress" | "onLongPress" | "accessibilityLabel"
  > {
  items: readonly ReactNode[];
  accessibleLabel: string;
  labels?: typeof defaultLabels;
  intervalMs?: number;
  paused?: boolean;
  defaultPaused?: boolean;
  onPausedChange?: (value: boolean) => void;
}
export function LiveTile({
  items,
  accessibleLabel,
  labels = defaultLabels,
  intervalMs = 5000,
  paused,
  defaultPaused = false,
  onPausedChange,
  ...props
}: LiveTileProps) {
  const { reduceMotion } = useTheme();
  const [active, setActive] = useState(AppState.currentState === "active");
  const [internal, setInternal] = useState(defaultPaused);
  const [index, setIndex] = useState(0);
  const stopped = paused ?? internal;
  const count = items.length;
  const canCycle = count > 1 && !reduceMotion && !props.disabled;
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) =>
      setActive(state === "active"),
    );
    return () => subscription.remove();
  }, []);
  useEffect(() => {
    if (!active || !canCycle || stopped) return;
    const timer = setInterval(
      () => setIndex((i) => (i + 1) % count),
      Number.isFinite(intervalMs) ? Math.max(1000, intervalMs) : 5000,
    );
    return () => clearInterval(timer);
  }, [active, canCycle, stopped, count, intervalMs]);
  return (
    <Tile
      {...props}
      accessible
      accessibilityLabel={accessibleLabel}
      accessibilityValue={
        canCycle
          ? { text: stopped ? labels.paused : labels.playing }
          : undefined
      }
      accessibilityHint={
        canCycle ? (stopped ? labels.resumeHint : labels.pauseHint) : undefined
      }
      onPress={
        canCycle
          ? () => {
              if (paused === undefined) setInternal(!stopped);
              onPausedChange?.(!stopped);
            }
          : undefined
      }
    >
      {count > 0 && (
        <Transition key={index} appear show preset="slide">
          {items[index % count]}
        </Transition>
      )}
      {canCycle && (
        <Text
          accessible={false}
          variant="caption"
          tone={props.accent === "subtle" ? "muted" : "onAccent"}
        >
          {stopped ? "▶ " + labels.resume : "Ⅱ " + labels.pause}
        </Text>
      )}
    </Tile>
  );
}

export interface TileGridProps extends Omit<ViewProps, "children"> {
  items: readonly { id: string; span?: number; content: ReactNode }[];
  minTileWidth?: number;
  maxColumns?: number;
}
export function TileGrid({
  items,
  minTileWidth = 140,
  maxColumns = 4,
  style,
  onLayout,
  ...props
}: TileGridProps) {
  const [width, setWidth] = useState(0);
  const gap = tokens.spacing.tight;
  const columns = Math.max(
    1,
    Math.min(
      Math.floor(maxColumns),
      Math.floor((width + gap) / (Math.max(1, minTileWidth) + gap)),
    ),
  );
  const cell = (width - gap * (columns - 1)) / columns;
  return (
    <View {...props} style={style} onLayout={onLayout}>
      <View
        style={{ flexDirection: "row", flexWrap: "wrap", gap }}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      >
        {items.map(({ id, span = 1, content }) => {
          const size = Math.max(1, Math.min(columns, Math.floor(span)));
          return (
            <View
              key={id}
              style={{
                width: width ? cell * size + gap * (size - 1) : "100%",
                minHeight: cell,
              }}
            >
              {content}
            </View>
          );
        })}
      </View>
    </View>
  );
}
