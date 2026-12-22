import { PhoneScroll, revealInPhone } from "./PhoneScroll.js";
import { createTileTracker } from "./tileReveal.generated.js";
import { Reflow, type TileReflow } from "./Reflow.js";
import { useStartBounds, startStyle } from "./StartWave.js";
import { planStartWave } from "./startWave.generated.js";
import {
  Children,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Animated,
  AppState,
  Easing,
  I18nManager,
  StyleSheet,
  useWindowDimensions,
  View,
  type ViewProps,
} from "react-native";
import {
  placeTiles,
  fitTileLayout,
  type TileMinimum,
  type TileLayout,
  type TileLayoutItem,
} from "./TileEditor.generated.js";
import { useTheme } from "./Theme.js";
import { phoneTurn, phoneTurnMs } from "./phoneFlip.generated.js";
import { usePresence } from "./Motion.js";

export interface TileBoardProps extends Omit<ViewProps, "children"> {
  layout: TileLayout;
  /** Grow cells to fit the parent and system font scale. */
  responsive?: boolean | TileMinimum;
  /** Enable animated placement, with an optional actively held tile. */
  reflow?: TileReflow;
  /** Content to fade in the same surface when no tiles are pinned. */
  empty?: ReactNode;
  columns?: number;
  gap?: number;
  /** Use when the host already knows the content width. */
  width?: number;
  /** Use the Phone launch sequence with this tile turning away last. */
  launchTile?: string;
  /** Use visible Start coordinates instead of a reading-order stagger. */
  mode?: "layered" | "start";
  appear?: boolean;
  show?: boolean;
  /** Reveal the first new ID on return inside a PhoneScreen. */
  revealNew?: boolean;
  /** Playback rate for the full board, including stagger. Zero skips motion. */
  speed?: number;
  version?: "8.0" | "8.1";
  /** Wait before entering, in milliseconds. */
  delay?: number;
  /** Keep the hidden, inert tiles mounted between transitions. */
  retainSpace?: boolean;
  /** Measured Start departure length, before the next surface enters. */
  onDepartureDuration?: (ms: number) => void;
  onEntered?: () => void;
  onExited?: () => void;
  renderTile: (
    item: TileLayoutItem,
    size: { width: number; height: number },
  ) => ReactNode;
}

const turn = 220;
function tileSpacing(count: number) {
  return Math.min(33, 240 / Math.max(1, count - 1));
}

/** Total staggered turn time, excluding any entrance delay. */
export function tileBoardDuration(count: number, selectedLast = false) {
  if (selectedLast && count > 1) return 400;
  return count > 0 ? turn + tileSpacing(count) * (count - 1) : 0;
}

/** A board of square cells with both row and column spans, in reading order. */
export function TileBoard({
  layout: baseLayout,
  responsive,
  reflow,
  empty,
  columns = 6,
  gap = 8,
  width,
  renderTile,
  launchTile,
  mode,
  appear = false,
  show = true,
  revealNew,
  delay = 0,
  speed = 1,
  version,
  retainSpace = false,
  onEntered,
  onDepartureDuration,
  onExited,
  style,
  onLayout,
  ...props
}: TileBoardProps) {
  const [measured, measure] = useState(0);
  const available = width ?? measured;
  const { fontScale } = useWindowDimensions();
  const layout = useMemo(
    () =>
      responsive
        ? fitTileLayout(baseLayout, {
            ...(typeof responsive === "object" ? responsive : {}),
            width: available,
            columns,
            gap,
            fontScale,
          })
        : baseLayout,
    [baseLayout, responsive, available, columns, gap, fontScale],
  );
  const { positions, rows } = useMemo(() => {
    const map = placeTiles(layout, columns);
    const positions = new Map<string, { column: number; row: number }>();
    map.forEach((line, row) =>
      line.split(" ").forEach((id, column) => {
        if (id !== "." && !positions.has(id))
          positions.set(id, { column, row });
      }),
    );
    return { positions, rows: map.length };
  }, [layout, columns]);
  // Drive all tile tracks from one native value. Reversing the timeline also
  // reverses the order and keeps each currently visible face in place.
  const spacing = tileSpacing(layout.length);
  const target = useMemo(
    () => layout.findIndex((item) => item.id === launchTile),
    [layout, launchTile],
  );
  const selectedLast = target >= 0 && layout.length > 1;
  const isEmpty = !layout.length && empty !== undefined;
  const gutter = Math.max(0, Math.min(gap, available / columns));
  const pitch = (available + gutter) / columns;
  const bounds = useStartBounds(
    mode === "start" && layout.length > 0 && available > 0,
    show,
    available,
    pitch * rows - gutter,
    launchTile,
  );
  const body = useContext(PhoneScroll);
  const tracker = useRef<ReturnType<typeof createTileTracker> | null>(null);
  useLayoutEffect(() => {
    if (!revealNew) {
      tracker.current = null;
      return;
    }
    const track = (tracker.current ??= createTileTracker());
    const added = track(show, layout);
    if (!added) return;
    const { id, span } = added;
    const first = added === layout[0];
    const position = positions.get(id);
    if (!position || !available) return;
    const y = revealInPhone(
      body,
      bounds.ref.current,
      first ? "first" : "tile",
      position.row * pitch,
      span.rows * pitch - gutter,
    );
    if (y !== undefined) bounds.reposition(y);
  });
  const { snapshot } = bounds;
  const wave = useMemo(
    () =>
      snapshot &&
      planStartWave(
        snapshot,
        layout.map(({ id, span }) => {
          const { column, row } = positions.get(id)!;
          const left = I18nManager.isRTL
            ? columns - column - span.columns
            : column;
          return {
            id,
            x: snapshot.x + left * pitch,
            y: snapshot.y + row * pitch,
            width: pitch * span.columns - gutter,
            height: pitch * span.rows - gutter,
          };
        }),
        snapshot.selected,
        snapshot.returning,
        version,
      ),
    [snapshot, layout, positions, columns, pitch, gutter, version],
  );
  const duration =
    wave?.duration ??
    (isEmpty ? 260 : tileBoardDuration(layout.length, selectedLast));
  const elapsed = speed > 0 && Number.isFinite(speed) ? duration / speed : 0;
  useLayoutEffect(() => {
    if (wave && !show && !snapshot?.returning) onDepartureDuration?.(elapsed);
  }, [wave, show, snapshot, elapsed, onDepartureDuration]);
  const { progress, present } = usePresence(
    {
      show: show || bounds.preparing,
      delay,
      appear,
      duration: elapsed,
      onEntered: () => {
        if (snapshot) bounds.entered();
        onEntered?.();
      },
      onExited: () => {
        if (snapshot) bounds.exited();
        onExited?.();
      },
    },
    Easing.linear,
  );
  // Map the five web turn keyframes directly onto the staggered timeline.
  // Keep the native graph attached across presses, exits and re-entries.
  const settledStart = mode === "start" && show && !appear && !wave;
  const tracks = useMemo(() => {
    const hidden = [1, 0.62, 0.315, 0.094, 0];
    return layout.map((item, index) => {
      const { column, row } = positions.get(item.id)!;
      const size = {
        width: pitch * item.span.columns - gutter,
        height: pitch * item.span.rows - gutter,
      };
      const placement = {
        position: "absolute" as const,
        start: column * pitch,
        top: row * pitch,
        ...size,
      };
      // Start uses a measured wave on departure. No fallback turn graph
      // needs to be attached to the idle board between launches.
      if (settledStart) return { item, style: placement };
      if (wave)
        return {
          item,
          style: {
            ...placement,
            ...startStyle(progress, wave, item.id, snapshot!.returning),
          },
        };
      // In the Lumia recordings the other tiles leave bottom-up before
      // the chosen one turns. Change the timing, never layout or reading order.
      const rank = index > target ? index - 1 : index;
      const chosen = target === index;
      const start = selectedLast
        ? chosen
          ? 0
          : 120 + (rank * 140) / Math.max(1, layout.length - 2)
        : index * spacing;
      const length = selectedLast ? (chosen ? 100 : 140) : turn;
      const inputRange = hidden.map(
        (_, step) => (start + (length * step) / (hidden.length - 1)) / duration,
      );
      const range = { inputRange, extrapolate: "clamp" as const };
      const style = {
        ...placement,
        opacity: progress.interpolate({
          ...range,
          outputRange: hidden.map((h) => 1 - h),
        }),
        transformOrigin: [
          -column * pitch,
          (pitch * rows - gutter) / 2 - row * pitch,
          0,
        ],
        transform: [
          { perspective: available * 2.45 },
          {
            translateX: progress.interpolate({
              ...range,
              outputRange: hidden.map((h) => -available * 0.108 * h),
            }),
          },
          {
            rotateY: progress.interpolate({
              ...range,
              outputRange: hidden.map((h) => -88 * h + "deg"),
            }),
          },
        ],
      };
      return { item, style };
    });
  }, [
    layout,
    positions,
    target,
    selectedLast,
    pitch,
    gutter,
    rows,
    spacing,
    duration,
    progress,
    wave,
    settledStart,
    snapshot,
    available,
  ]);
  // Measuring and then attaching a wave changes only the outer transforms.
  // Reuse the rendered content across those commits, including live faces.
  const mounted = present || retainSpace;
  const faces = useMemo(
    () =>
      mounted && available > 0
        ? layout.map((item) =>
            renderTile(item, {
              width: pitch * item.span.columns - gutter,
              height: pitch * item.span.rows - gutter,
            }),
          )
        : [],
    [mounted, available, layout, renderTile, pitch, gutter],
  );
  if (!mounted) return null;
  return (
    <View
      {...props}
      ref={bounds.ref}
      collapsable={mode === "start" ? false : props.collapsable}
      {...(!show && {
        pointerEvents: "none",
        accessibilityElementsHidden: true,
        importantForAccessibility: "no-hide-descendants",
      })}
      style={[
        style,
        {
          ...(width !== undefined && { width }),
          height: isEmpty ? undefined : rows ? pitch * rows - gutter : 0,
        },
      ]}
      onLayout={(event) => {
        if (width === undefined) measure(event.nativeEvent.layout.width);
        onLayout?.(event);
      }}
    >
      {isEmpty && (
        <Animated.View style={{ opacity: progress }}>{empty}</Animated.View>
      )}
      {available > 0 &&
        tracks.map(({ item, style }, index) =>
          reflow ? (
            <Reflow
              key={item.id}
              id={item.id}
              placement={style}
              drag={reflow}
              speed={speed}
            >
              <Animated.View style={[style, { top: 0, start: 0 }]}>
                {faces[index]}
              </Animated.View>
            </Reflow>
          ) : (
            <Animated.View key={item.id} style={style}>
              {faces[index]}
            </Animated.View>
          ),
        )}
    </View>
  );
}

export function TileMosaic({ children, style, ...props }: ViewProps) {
  const count = Children.count(children);
  const dimension = Math.max(1, Math.ceil(Math.sqrt(count)));
  return (
    <View {...props} style={[{ flex: 1 }, style]}>
      {Children.map(children, (child, index) => (
        <View
          style={{
            position: "absolute",
            start: (((index % dimension) * 100) / dimension +
              "%") as `${number}%`,
            top: ((Math.floor(index / dimension) * 100) / dimension +
              "%") as `${number}%`,
            width: (100 / dimension + "%") as `${number}%`,
            height: (100 / dimension + "%") as `${number}%`,
          }}
        >
          {child}
        </View>
      ))}
    </View>
  );
}

export interface FlipArtworkProps {
  /** Phone turns take 750 ms regardless of the cycle length. */
  motion?: "standard" | "phone";
  front: ReactNode;
  back: ReactNode;
  paused?: boolean;
  /** Milliseconds before the first cycle. */
  delay?: number;
  /** Duration of a complete round trip, including both rests, in milliseconds. */
  duration?: number;
}

/** Decorative artwork only. Put the accessible summary on the owning tile. */
export function FlipArtwork({
  front,
  back,
  paused = false,
  delay = 0,
  duration = 12000,
  motion = "standard",
}: FlipArtworkProps) {
  const { reduceMotion } = useTheme();
  const [active, setActive] = useState(AppState.currentState === "active");
  const [angle] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) =>
      setActive(state === "active"),
    );
    return () => subscription.remove();
  }, []);
  const [turns, setTurns] = useState(0);
  const running = useRef<Animated.CompositeAnimation | null>(null);
  const phone = motion === "phone";
  const rotations = useMemo(
    () => [
      angle.interpolate({
        inputRange: [0, 2],
        outputRange: phone ? ["0deg", "360deg"] : ["0deg", "-360deg"],
      }),
      angle.interpolate({
        inputRange: [0, 2],
        outputRange: phone ? ["-180deg", "180deg"] : ["180deg", "-180deg"],
      }),
    ],
    [angle, phone],
  );
  const enabled =
    active && !reduceMotion && Number.isFinite(duration) && duration > 0;

  useEffect(() => {
    if (!enabled) angle.setValue(turns % 2);
    return () => {
      running.current?.stop();
      running.current = null;
    };
  }, [angle, enabled, turns]);

  // Cancel the next turn on press. Let an in-flight turn land on its face
  // instead of resetting every photo to the front during navigation.
  useEffect(() => {
    if (paused || !enabled || running.current) return;
    const cycle = Math.max(3000, duration);
    const back = turns % 2 === 1;
    const turnMs = phone ? phoneTurnMs : cycle * 0.06;
    const rest =
      turns === 0
        ? Math.max(0, delay) + cycle * 0.32
        : cycle * (back ? 0.44 : 0.56) - turnMs;
    const timer = setTimeout(() => {
      const animation = Animated.timing(angle, {
        toValue: back ? 2 : 1,
        duration: turnMs,
        easing: phone ? phoneTurn : Easing.bezier(0.55, 0, 0.25, 1),
        isInteraction: false,
        useNativeDriver: true,
      });
      running.current = animation;
      animation.start(({ finished }) => {
        if (!finished || running.current !== animation) return;
        running.current = null;
        if (back) angle.setValue(0);
        setTurns(turns + 1);
      });
    }, rest);
    return () => clearTimeout(timer);
  }, [angle, enabled, paused, delay, duration, turns, phone]);
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}
    >
      {[front, back].map((face, i) => (
        <Animated.View
          key={i}
          style={[
            StyleSheet.absoluteFill,
            {
              backfaceVisibility: "hidden",
              transform: [{ perspective: 700 }, { rotateX: rotations[i] }],
            },
          ]}
        >
          {face}
        </Animated.View>
      ))}
    </View>
  );
}
