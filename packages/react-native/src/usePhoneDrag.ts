import { useLayoutEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  PanResponder,
  type PanResponderGestureState,
} from "react-native";
import type { NavigationItem } from "./Navigation.js";

interface Drag {
  from: string;
  to: string;
  direction: number;
  released?: number;
}

interface DragOptions {
  items: readonly Pick<NavigationItem, "id">[];
  index: number;
  width: number;
  rtl: number;
  reduceMotion: boolean;
  select: (id: string) => void;
}

// The selected ID stays under host control. Only the two visible panels
// participate, even when the list wraps around in the middle of a gesture.
export function usePhoneDrag({
  items,
  index,
  width,
  rtl,
  reduceMotion,
  select,
}: DragOptions): {
  drag: Drag | undefined;
  position: Animated.Value;
  swipe: ReturnType<typeof PanResponder.create>;
} {
  const [position] = useState(() => new Animated.Value(0));
  const [drag, setDrag] = useState<Drag>();
  const selected = items[index]?.id;
  const session = useRef<{
    from: string;
    direction: number;
    offset: number;
  } | null>(null);
  const valid =
    drag &&
    items.some((x) => x.id === drag.to) &&
    items.some((x) => x.id === drag.from);
  useLayoutEffect(() => {
    session.current = null;
    setDrag(undefined);
  }, [width, rtl, reduceMotion]);

  useLayoutEffect(() => {
    if (!drag) return;
    if (
      !valid ||
      reduceMotion ||
      (selected !== drag.from &&
        (drag.released === undefined || selected !== drag.to))
    ) {
      session.current = null;
      setDrag(undefined);
      return;
    }
    if (drag.released === undefined) return;
    // A controlled host may decline a request. Resolve against the committed
    // selection after the release event, never against an optimistic ID.
    const target = selected === drag.to ? drag.direction : 0;
    const remaining = Math.abs(target - drag.released);
    if (remaining < 0.001) {
      setDrag(undefined);
      return;
    }
    const animation = Animated.timing(position, {
      toValue: target,
      duration: Math.round(100 + 220 * remaining),
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    let live = true;
    animation.start(({ finished }) => {
      if (live && finished) setDrag(undefined);
    });
    return () => {
      live = false;
      animation.stop();
    };
  }, [drag, selected, valid, position, reduceMotion]);

  function move(dx: number) {
    const active = session.current;
    if (!active || active.from !== selected || !width || items.length < 2)
      return;
    const p = Math.max(-1, Math.min(1, active.offset - (dx * rtl) / width));
    const direction = Math.sign(p) || active.direction || 1;
    const to = items[(index + direction + items.length) % items.length].id;
    if (!reduceMotion) {
      if (active.direction !== direction) {
        active.direction = direction;
        setDrag({ from: selected, to, direction });
      }
      position.setValue(p);
    }
    return { from: selected, to, direction, released: p };
  }
  function finish(g: PanResponderGestureState, cancelled = false) {
    const step = move(g.dx);
    session.current = null;
    if (!step) return;
    if (!reduceMotion) setDrag(step);
    const travel = Math.abs(step.released) * width;
    const velocity = -g.vx * rtl * step.direction;
    const flick = travel >= 24 && velocity >= 0.45;
    if (
      !cancelled &&
      velocity > -0.45 &&
      (travel >= Math.min(50, width * 0.2) || flick)
    )
      select(step.to);
  }

  // PanResponder retains touch history. Recreating it on layout or when a
  // neighbour mounts loses the next move and the final release coordinates.
  const actions = {
    wants: (g: PanResponderGestureState) =>
      width > 0 &&
      items.length > 1 &&
      g.numberActiveTouches === 1 &&
      Math.abs(g.dx) > 10 &&
      Math.abs(g.dx) > Math.abs(g.dy) * 1.4,
    begin: () => {
      const active = { from: selected, direction: 0, offset: 0 };
      session.current = active;
      if (drag?.released !== undefined) {
        // Pick up a settling page from its current native position.
        position.stopAnimation((p) => {
          if (session.current === active && !active.direction) {
            active.offset = p - (drag.to === selected ? drag.direction : 0);
            move(0);
          }
        });
      }
    },
    move,
    finish,
  };
  const handlers = useRef(actions);
  useLayoutEffect(() => {
    handlers.current = actions;
  });
  const [swipe] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => handlers.current.wants(g),
      onPanResponderGrant: () => handlers.current.begin(),
      onPanResponderMove: (_, g) => {
        handlers.current.move(g.dx);
      },
      onPanResponderRelease: (_, g) => handlers.current.finish(g),
      onPanResponderTerminate: (_, g) => handlers.current.finish(g, true),
    }),
  );
  return { drag: valid ? drag : undefined, position, swipe };
}
