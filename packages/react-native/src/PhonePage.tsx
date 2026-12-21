import { NavigationContext } from "./phoneNavigation.generated.js";
import {
  createContext,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type RefObject,
} from "react";
import {
  Animated,
  Dimensions,
  Easing,
  I18nManager,
  View,
  type ViewProps,
} from "react-native";
import {
  planPhoneMotion,
  phoneSample,
  type PhoneOptions,
  type PhoneRole,
  type PhoneTrack,
} from "./phoneMotion.generated.js";
import { usePresence } from "./Motion.js";
import { StartViewport } from "./StartWave.js";

type Surface = ComponentRef<typeof View>;
type Registration = { node: RefObject<Surface | null>; role: PhoneRole };
type Plan = ReturnType<typeof planPhoneMotion>;
type PartStyle = ReturnType<typeof trackStyle>;
const Slots = createContext<{
  parts: Map<string, Registration>;
  styles: Map<string, PartStyle>;
} | null>(null);

function trackStyle(
  clock: Animated.Value,
  t: PhoneTrack,
  total: number,
  slide?: PhoneTrack,
) {
  const incoming = t.leg.endsWith("In");
  const time = (f: number) => (t.delay + t.duration * f) / total;
  const steps = t.kind === "label" ? 48 : 32;
  const offsets =
    t.sequence?.offsets ??
    Array.from({ length: steps + 1 }, (_, i) => i / steps);
  const samples = offsets.map((_, i) => {
    const f = offsets[incoming ? i : offsets.length - 1 - i];
    const pose = phoneSample(t, f);
    const a = (pose.angle * Math.PI) / 180;
    const dx = t.pivot * (Math.cos(a) - 1) + t.depth * Math.sin(a);
    const distance =
      t.camera + t.pivot * Math.sin(a) - t.depth * (Math.cos(a) - 1);
    return {
      ...pose,
      x: t.sequence && I18nManager.isRTL ? -pose.x : pose.x,
      scaleX: pose.scaleX * pose.scale,
      scaleY: pose.scaleY * pose.scale,
      dx,
      distance,
      scale: (pose.scale * t.camera) / distance,
      input: incoming ? time(f) : 1 - time(f),
    };
  });
  const range = {
    inputRange: samples.map((s) => s.input),
    extrapolate: "clamp" as const,
  };
  const number = (
    field:
      | "x"
      | "y"
      | "dx"
      | "distance"
      | "opacity"
      | "scale"
      | "scaleX"
      | "scaleY",
  ) =>
    clock.interpolate({ ...range, outputRange: samples.map((s) => s[field]) });
  const degrees = (field: "angle" | "tilt") =>
    clock.interpolate({
      ...range,
      outputRange: samples.map((s) => s[field] + "deg"),
    });
  const hinge = t.kind === "turn" || t.kind === "swing";
  const start = range.inputRange[0];
  const opacity =
    t.kind === "turn"
      ? clock.interpolate({
          inputRange: [start, start + (0.001 * t.duration) / total],
          outputRange: [0, 1],
          extrapolate: "clamp",
        })
      : number("opacity");
  if (t.sequence)
    return {
      opacity,
      transformOrigin: t.sequence.anchor
        ? I18nManager.isRTL
          ? "right center"
          : "left center"
        : "center",
      transform: [
        { translateX: number("x") },
        { translateY: number("y") },
        { scaleX: number("scaleX") },
        { scaleY: number("scaleY") },
      ],
    };
  if (hinge)
    return {
      opacity,
      transformOrigin: [t.originX, t.originY, 0],
      transform: [
        ...(slide
          ? [
              {
                translateX: clock.interpolate({
                  inputRange: samples.map(
                    (_, i) =>
                      (slide.delay + (slide.duration * i) / steps) / total,
                  ),
                  outputRange: samples.map(
                    (_, i) => phoneSample(slide, i / steps).x,
                  ),
                  extrapolate: "clamp",
                }),
              },
            ]
          : []),
        { scale: number("scale") },
        { perspective: number("distance") },
        { translateX: number("dx") },
        { rotateY: degrees("angle") },
      ],
    };
  return {
    opacity,
    transformOrigin:
      t.kind === "label" && t.leg.startsWith("forward")
        ? "left bottom"
        : "center",
    transform: [
      { translateX: number("x") },
      { translateY: number("y") },
      { rotateX: degrees("tilt") },
      { scale: number("scale") },
    ],
  };
}

export interface PhonePartProps extends ViewProps {
  part?: PhoneRole;
  itemId?: string;
}
export function PhonePart({
  part = "row",
  itemId,
  children,
  style,
  ...props
}: PhonePartProps) {
  const context = useContext(Slots);
  const id = useId();
  const key = itemId || id;
  const node = useRef<Surface>(null);
  const parts = context?.parts;
  useLayoutEffect(() => {
    if (!parts) return;
    parts.set(key, { node, role: part });
    return () => {
      parts.delete(key);
    };
  }, [parts, key, part]);
  return (
    <Animated.View
      ref={node}
      {...props}
      collapsable={false}
      style={[style, context?.styles.get(key)]}
    >
      <Slots.Provider value={null}>{children}</Slots.Provider>
    </Animated.View>
  );
}

// Keep standalone pivot children attached to the gesture surface. A nested
// page layer is needed only when this component can register with a page.
export function PhoneLayer(props: PhonePartProps) {
  return useContext(Slots) ? <PhonePart {...props} /> : <>{props.children}</>;
}

export interface PhonePageProps extends ViewProps, Omit<PhoneOptions, "leg"> {
  show: boolean;
  appear?: boolean;
  retainSpace?: boolean;
  direction?: "forward" | "backward";
  speed?: number;
  onEntered?: () => void;
  onExited?: () => void;
}
export function PhonePage({
  show,
  appear = false,
  retainSpace = false,
  direction = "forward",
  preset,
  version,
  selectedId,
  continuum,
  transition,
  speed: playbackRate,
  onEntered,
  onExited,
  children,
  style,
  ...props
}: PhonePageProps) {
  const inherited = useContext(NavigationContext)?.speed;
  const speed = playbackRate ?? inherited ?? 1;
  const viewport = useContext(StartViewport);
  const root = useRef<Surface>(null);
  const listOrigin = useRef<number | undefined>(undefined);
  const [parts] = useState(() => new Map<string, Registration>());
  const [run, setRun] = useState<{ show: boolean; plan: Plan | null }>({
    show: show && !appear,
    plan: null,
  });
  // Stage layout before starting the single native driver. If redirected during
  // playback, keep the attached graph and run it back from the displayed frame.
  useLayoutEffect(() => {
    if (show === run.show) return;
    // An instant handoff (e.g. behind Android Recents) must never attach
    // a new set of native tracks at the outgoing clock's hidden endpoint.
    if (!(speed > 0 && Number.isFinite(speed))) {
      setRun({ show, plan: null });
      return;
    }
    if (run.plan) {
      setRun({ show, plan: run.plan });
      return;
    }
    const frame = root.current?.getBoundingClientRect?.();
    const clip = viewport?.current?.getBoundingClientRect?.();
    // The host restores the old list scroll on the next frame, after handoff.
    // Use the departure offset for that first returning measurement.
    const list = preset === "apps" && clip?.height;
    if (list && (!show || listOrigin.current === undefined))
      listOrigin.current = (frame?.y ?? 0) - clip.y;
    const screen = frame?.width
      ? {
          width: frame.width,
          height: list || Math.min(frame.height, clip?.height || frame.height),
        }
      : Dimensions.get("window");
    const measured = Array.from(parts, ([id, { node, role }]) => {
      const r = node.current?.getBoundingClientRect?.();
      return {
        id,
        role,
        x: (r?.x ?? 0) - (frame?.x ?? 0),
        y: (r?.y ?? 0) - (frame?.y ?? 0) + (list ? listOrigin.current ?? 0 : 0),
        width: r?.width ?? 0,
        height: r?.height ?? 0,
      };
    });
    const leg =
      direction === "forward"
        ? show
          ? "forwardIn"
          : "forwardOut"
        : show
          ? "backwardIn"
          : "backwardOut";
    setRun({
      show,
      plan: planPhoneMotion(screen, measured, {
        leg,
        preset,
        version,
        continuum,
        transition,
        selectedId,
      }),
    });
  }, [
    parts,
    run,
    show,
    speed,
    viewport,
    direction,
    preset,
    version,
    continuum,
    transition,
    selectedId,
  ]);
  const duration =
    speed > 0 && Number.isFinite(speed) ? (run.plan?.duration ?? 0) / speed : 0;
  function finish() {
    setRun({ show: run.show, plan: null });
    if (run.show) onEntered?.();
    else onExited?.();
  }
  const { progress, present } = usePresence(
    { show: run.show, duration, onEntered: finish, onExited: finish },
    Easing.linear,
  );
  const context = useMemo(() => {
    const styles = new Map<string, PartStyle>();
    if (run.plan)
      for (const track of run.plan.tracks) {
        // A hub without marked children uses the root for both swing and slide.
        if (!track.id && track.kind === "slide") continue;
        const slide =
          track.kind === "swing"
            ? run.plan.tracks.find((t) => !t.id && t.kind === "slide")
            : undefined;
        styles.set(
          track.id,
          trackStyle(progress, track, run.plan.duration, slide),
        );
      }
    return { parts, styles };
  }, [run.plan, progress, parts]);
  if (!present && !show && !retainSpace) return null;
  return (
    <Animated.View
      ref={root}
      {...props}
      collapsable={false}
      {...(!show && {
        pointerEvents: "none",
        accessibilityElementsHidden: true,
        importantForAccessibility: "no-hide-descendants",
      })}
      style={[style, context.styles.get(""), !present && { opacity: 0 }]}
    >
      <Slots.Provider value={context}>{children}</Slots.Provider>
    </Animated.View>
  );
}
