import {
  useLayoutEffect,
  useRef,
  type ComponentRef,
  type RefObject,
} from "react";
import {
  Animated,
  AppState,
  I18nManager,
  type GestureResponderEvent,
  type ScrollView,
  type ScrollViewProps,
} from "react-native";
import { tileMotion, trackTileDrag } from "./launcherModel.generated.js";
import type { useLauncher } from "./useLauncher.generated.js";

type Model = Pick<
  ReturnType<typeof useLauncher>,
  "lift" | "shift" | "release" | "moving"
>;
export function useStartDrag(
  board: RefObject<ComponentRef<typeof ScrollView> | null>,
  pitch: number,
  { lift, shift, release, moving }: Model,
) {
  const viewport = useRef({ top: 0, height: 0, scroll: 0, max: 0, content: 0 });
  const lower = useRef(false);
  const pickupPitch = useRef(pitch);
  const position = useRef<Animated.ValueXY | null>(null);
  const down = useRef<{ x: number; y: number } | null>(null);
  const track = useRef<ReturnType<typeof trackTileDrag> | null>(null);
  function stop() {
    track.current?.stop();
    track.current = null;
    down.current = null;
  }
  function finish(save: boolean) {
    if (!track.current) return;
    stop();
    release(save, lower.current);
  }
  useLayoutEffect(() => {
    if (!moving) {
      stop();
      return;
    }
    return stop;
  }, [moving]);
  useLayoutEffect(() => {
    if (!moving) return;
    if (pitch !== pickupPitch.current) {
      finish(false);
      return;
    }
    const change = AppState.addEventListener("change", (state) => {
      if (state !== "active") finish(false);
    });
    return () => change.remove();
  });
  const scroll: ScrollViewProps = {
    scrollEnabled: !moving,
    scrollEventThrottle: 16,
    removeClippedSubviews: false,
    onScroll: (e) => {
      if (!track.current)
        viewport.current.scroll = e.nativeEvent.contentOffset.y;
    },
    onLayout: (e) => {
      const v = viewport.current;
      v.height = e.nativeEvent.layout.height;
      v.max = Math.max(0, v.content - v.height);
      board.current?.measureInWindow?.((_, y) => {
        v.top = y;
      });
    },
    onContentSizeChange: (_, height) => {
      const v = viewport.current;
      v.content = height;
      v.max = Math.max(0, height - v.height);
    },
  };
  function gesture(id: string) {
    return {
      delayLongPress: tileMotion.hold,
      onTouchStart: ({ nativeEvent: e }: GestureResponderEvent) => {
        if (e.touches.length > 1) {
          down.current = null;
          finish(false);
          return;
        }
        lower.current =
          e.pageY > viewport.current.top + viewport.current.height / 2;
        down.current = { x: e.pageX, y: e.pageY };
      },
      onLongPress: () => {
        const point = down.current;
        if (!point) return;
        pickupPitch.current = pitch;
        const origin = lift(id);
        if (!origin) return;
        const rtl = I18nManager.isRTL;
        track.current = trackTileDrag(
          point.x,
          point.y,
          pitch,
          rtl,
          viewport.current,
          (y) => board.current?.scrollTo({ y, animated: false }),
          (dx, dy) =>
            position.current?.setValue({
              x: origin.column * pitch * (rtl ? -1 : 1) + dx,
              y: origin.row * pitch + dy,
            }),
          shift,
        );
      },
      onTouchMove: ({ nativeEvent: e }: GestureResponderEvent) => {
        if (e.touches.length > 1) {
          down.current = null;
          finish(false);
          return;
        }
        lower.current =
          e.pageY > viewport.current.top + viewport.current.height / 2;
        track.current?.move(e.pageX, e.pageY);
      },
      onTouchEnd: () => finish(true),
      onTouchCancel: () => finish(false),
    };
  }
  return { position, gesture, scroll };
}
