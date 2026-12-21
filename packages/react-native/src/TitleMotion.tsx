import {
  createContext,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type RefObject,
} from "react";
import {
  Animated,
  Easing,
  I18nManager,
  StyleSheet,
  View,
  useWindowDimensions,
  type ViewProps,
  type LayoutRectangle,
} from "react-native";
import { usePresence, type TransitionProps } from "./Motion.js";
import { Text, type TextProps } from "./Typography.js";
import { useTheme } from "./Theme.js";

export interface ContinuumTitleProps
  extends Omit<TextProps, "ref" | "children"> {
  children: string;
}
interface Endpoint {
  node: ComponentRef<typeof Text>;
  props: ContinuumTitleProps;
  hide: (hidden: boolean) => void;
}
export type TitleRef = RefObject<Endpoint | null>;
const TitleSlot = createContext<TitleRef | null>(null);
export type TitleTransition = "turnstile" | "drop" | "continuum";
interface PageMotion {
  progress: Animated.Value;
  width: number;
  transition: TitleTransition;
  descending: boolean;
}
const PageClock = createContext<PageMotion | null>(null);
const AnimatedText = Animated.createAnimatedComponent(Text);

// A nested hub owns its own tile captions, even when the parent page is
// animating. Only its selected tile should register a source.
export function TileTitleScope({
  source,
  children,
}: {
  source: TitleRef | null;
  children: ReactNode;
}) {
  return (
    <PageClock.Provider value={null}>
      <TitleSlot.Provider value={source}>{children}</TitleSlot.Provider>
    </PageClock.Provider>
  );
}

export function TileCaption(props: ContinuumTitleProps) {
  const slot = useContext(TitleSlot);
  const clock = useContext(PageClock);
  return slot && !clock ? <ContinuumTitle {...props} /> : <Text {...props} />;
}

// The Lumia 625 recording shows the title about 10% of a screen width
// from rest at 57.441 s and only 2.5% away one source frame later.
// Keep the hinge below the text so its baseline turns in perspective.
export function useHeadingMotion() {
  const page = useContext(PageClock);
  return useMemo(() => {
    if (!page) return null;
    const { progress, width, transition, descending } = page;
    const rtl = I18nManager.isRTL ? -1 : 1;
    const drop = transition === "drop";
    const inputRange = [0, 0.15, 0.3, 0.41, 0.52, 0.74, 1];
    const track = (values: number[]) =>
      progress.interpolate({ inputRange, outputRange: values });
    const origin = rtl < 0 ? "right" : "left";
    const transform = drop
      ? [
          {
            translateY: progress.interpolate({
              inputRange: [0, 0.36, 0.5, 0.64, 0.82, 1],
              outputRange: [1, 1, 0.51, 0.18, 0.025, 0].map(
                (t) => t * width * (descending ? 0.22 : -0.19),
              ),
            }),
          },
        ]
      : [
          { perspective: width * 3.4 },
          {
            translateX: track(
              [0.26, 0.19, 0.1, 0.025, 0.008, 0, 0].map((t) => t * width * rtl),
            ),
          },
          {
            translateY: track(
              [0.07, 0.04, 0.018, 0.004, 0, 0, 0].map((t) => t * width),
            ),
          },
          {
            rotateY: progress.interpolate({
              inputRange,
              outputRange: [60, 47, 26, 6, 1.5, 0, 0].map(
                (n) => n * rtl + "deg",
              ),
            }),
          },
        ];
    return {
      opacity: drop
        ? progress.interpolate({
            inputRange: [0, 0.36, 0.52, 1],
            outputRange: [0, 0, 1, 1],
          })
        : track([0, 0, 1, 1, 1, 1, 1]),
      transform,
      origin: drop
        ? "center center"
        : origin + " " + Math.round(width * 0.58) + "px",
      body: progress.interpolate({
        inputRange: drop ? [0, 0.1, 0.32, 1] : [0, 0.38, 0.51, 1],
        outputRange: [0, 0, 1, 1],
      }),
    };
  }, [page]);
}

/** Place the first row behind the landing heading on a TileHub page. */
export function PageBody({ style, ...props }: ViewProps) {
  const arrival = useHeadingMotion();
  return (
    <Animated.View
      {...props}
      style={[style, arrival && { opacity: arrival.body }]}
    />
  );
}

/** Mark one tile caption and the matching destination heading in a TileHub. */
export function ContinuumTitle(props: ContinuumTitleProps) {
  const slot = useContext(TitleSlot);
  const motion = useHeadingMotion();
  const node = useRef<ComponentRef<typeof Text>>(null);
  const [hidden, hide] = useState(false);
  useLayoutEffect(() => {
    if (!slot || !node.current) return;
    const endpoint = { node: node.current, props, hide };
    slot.current = endpoint;
    return () => {
      if (slot.current === endpoint) slot.current = null;
    };
  }, [slot, props]);
  return (
    <AnimatedText
      {...props}
      ref={node}
      style={[
        props.style,
        motion && {
          opacity: motion.opacity,
          transformOrigin: motion.origin,
          transform: motion.transform,
        },
        // The native driver still owns opacity while the page is turning.
        // Hide only the ink, keeping layout and accessibility intact.
        slot &&
          hidden && {
            color: "transparent",
            textShadowColor: "transparent",
            textDecorationColor: "transparent",
          },
      ]}
    />
  );
}

interface Flight {
  from: LayoutRectangle;
  to: LayoutRectangle;
  title: ContinuumTitleProps;
}

function MovingTitle({
  flight,
  clock,
}: {
  flight: Flight;
  clock: Animated.Value;
}) {
  const { from, to, title } = flight;
  const rtl = I18nManager.isRTL;
  const style = StyleSheet.flatten(title.style);
  const motion = useMemo(() => {
    const move = (start: number, end: number) =>
      clock.interpolate({
        inputRange: [0, 0.25, 0.5, 0.75, 1],
        outputRange: [0, 0.49, 0.88, 0.98, 1].map(
          (t) => start + (end - start) * t,
        ),
      });
    const dx = from.x - to.x + (rtl ? from.width - to.width : 0);
    return {
      transformOrigin: rtl ? "right center" : "left center",
      transform: [
        { translateX: move(dx, 0) },
        { translateY: move(from.y - to.y + (from.height - to.height) / 2, 0) },
        { scale: move(from.height / to.height, 1) },
      ],
    };
  }, [from, to, clock, rtl]);
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          position: "absolute",
          top: to.y,
          left: to.x,
          width: to.width,
          height: to.height,
        },
        motion,
      ]}
    >
      <Text
        accessible={false}
        variant={title.variant}
        tone={title.tone}
        numberOfLines={1}
        allowFontScaling={title.allowFontScaling}
        maxFontSizeMultiplier={title.maxFontSizeMultiplier}
        style={Object.fromEntries(
          Object.entries(style ?? {}).filter(([key]) =>
            [
              "fontSize",
              "fontWeight",
              "fontFamily",
              "letterSpacing",
              "color",
              "lineHeight",
              "fontStyle",
              "fontVariant",
              "textTransform",
            ].includes(key),
          ),
        )}
      >
        {title.children}
      </Text>
    </Animated.View>
  );
}

interface DetailProps extends TransitionProps {
  titleTransition: TitleTransition;
  width?: number;
  source: TitleRef;
  root: RefObject<ComponentRef<typeof View> | null>;
}

export function DetailTransition({
  titleTransition,
  width,
  source,
  root,
  show,
  delay,
  duration,
  onExited,
  style,
  children,
  ...props
}: DetailProps) {
  const window = useWindowDimensions();
  const pageWidth = width && width > 0 ? width : window.width;
  const target = useRef<Endpoint | null>(null);
  const [flight, setFlight] = useState<Flight | null>(null);
  const [entered, setEntered] = useState(false);
  const { reduceMotion } = useTheme();
  const { progress } = usePresence(
    {
      show,
      appear: true,
      delay,
      duration,
      onExited,
      onEntered: () => setEntered(true),
    },
    Easing.linear,
  );
  const moving =
    titleTransition === "continuum" && !reduceMotion && (!show || !entered);
  // Reverse an interrupted entrance on its current path. A settled detail
  // continues down on Back, as in the Messaging conversation.
  const descending = titleTransition === "drop" && entered;
  const page = useMemo(
    () => ({
      progress,
      width: pageWidth,
      transition: titleTransition,
      descending,
    }),
    [progress, pageWidth, titleTransition, descending],
  );
  useLayoutEffect(() => {
    if (!show && titleTransition === "continuum") setEntered(false);
  }, [show, titleTransition]);
  useLayoutEffect(() => {
    const start = source.current,
      end = target.current,
      parent = root.current;
    if (
      !moving ||
      !start ||
      !end ||
      !parent ||
      start.props.children !== end.props.children
    )
      return;
    let current = true;
    const skip = () => {};
    // measureLayout excludes ancestor transforms. Measuring in window space
    // here would sample the turning board and the still edge-on destination.
    start.node.measureLayout?.(
      parent,
      (x, y, width, height) => {
        if (!current || width <= 0 || height <= 0) return;
        end.node.measureLayout?.(
          parent,
          (tx, ty, tw, th) => {
            if (!current || tw <= 0 || th <= 0) return;
            start.hide(true);
            end.hide(true);
            setFlight({
              from: { x, y, width, height },
              to: { x: tx, y: ty, width: tw, height: th },
              title: end.props,
            });
          },
          skip,
        );
      },
      skip,
    );
    return () => {
      current = false;
      start.hide(false);
      end.hide(false);
      setFlight(null);
    };
  }, [moving, root, source, show]);
  // Give a travelling label time to clear the first line of detail text.
  // The same curve hides that line before the label crosses it on Back.
  const paired = moving && flight !== null;
  const turn = useMemo(() => {
    if (titleTransition === "drop")
      return {
        opacity: progress.interpolate({
          inputRange: [0, 0.12, 0.32, 1],
          outputRange: [0, 0, 1, 1],
        }),
      };
    const rtl = I18nManager.isRTL ? -1 : 1;
    return {
      opacity: progress.interpolate({
        inputRange: paired ? [0, 0.4, 0.72, 1] : [0, 0.15, 0.3, 1],
        outputRange: paired ? [0, 0, 0.96, 1] : [0, 0, 1, 1],
      }),
      transformOrigin: rtl < 0 ? "right center" : "left center",
      transform: [
        { perspective: pageWidth * 3.4 },
        {
          rotateY: progress.interpolate({
            inputRange: paired
              ? [0, 0.18, 0.5, 0.8, 1]
              : [0, 0.15, 0.3, 0.41, 0.65, 1],
            outputRange: (paired
              ? [78, 72, 32, 3, 0]
              : [65, 28, 12, 3, 0, 0]
            ).map((n) => n * rtl + "deg"),
          }),
        },
      ],
    };
  }, [progress, paired, pageWidth, titleTransition]);
  return (
    <>
      <Animated.View
        {...props}
        {...(!show && {
          pointerEvents: "none",
          accessibilityElementsHidden: true,
          importantForAccessibility: "no-hide-descendants",
        })}
        style={[style, turn]}
      >
        <PageClock.Provider value={page}>
          <TitleSlot.Provider value={target}>{children}</TitleSlot.Provider>
        </PageClock.Provider>
      </Animated.View>
      {moving && flight && <MovingTitle flight={flight} clock={progress} />}
    </>
  );
}
