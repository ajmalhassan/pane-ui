"use client";
import { useContext, useRef, type HTMLAttributes } from "react";
import { NavigationContext } from "./phoneNavigation.js";
import { useBrowserLayoutEffect, watchMotion } from "./usePresence.js";
import { phoneChangeMotion, type PhoneChangeOptions } from "./phoneKit.js";

export function PhoneChange({
  value,
  effect,
  appear,
  ...props
}: PhoneChangeOptions & HTMLAttributes<HTMLDivElement>) {
  const ref = useRef<HTMLDivElement>(null);
  const previous = useRef(appear ? undefined : value);
  const speed = useContext(NavigationContext)?.speed ?? 1;
  useBrowserLayoutEffect(() => {
    const el = ref.current,
      from = previous.current;
    previous.current = value;
    if (
      !el?.animate ||
      from === value ||
      !(speed > 0 && Number.isFinite(speed))
    )
      return;
    let animation: Animation | undefined;
    const watcher = watchMotion(() => animation?.cancel());
    if (!watcher.skip) {
      const { x, y, opacity, duration } = phoneChangeMotion(
        effect,
        from !== undefined && value < from,
      );
      const dx = getComputedStyle(el).direction === "rtl" ? -x : x;
      animation = el.animate(
        [
          { transform: `translate3d(${dx}px,${y}px,0)`, opacity },
          { transform: "translate3d(0,0,0)", opacity: 1 },
        ],
        { duration: duration / speed, easing: "cubic-bezier(.15,.7,.25,1)" },
      );
    }
    return () => {
      if (appear && from === undefined) previous.current = undefined;
      watcher.dispose();
      animation?.cancel();
    };
  }, [value, effect, speed, appear]);
  return <div ref={ref} {...props} />;
}
