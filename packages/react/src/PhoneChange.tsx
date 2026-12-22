"use client";
import {
  createContext,
  type RefObject,
  useContext,
  useRef,
  type HTMLAttributes,
} from "react";
import { revealElement } from "./revealElement.js";
import { NavigationContext } from "./phoneNavigation.js";
import { useBrowserLayoutEffect, watchMotion } from "./usePresence.js";
import { phoneChangeMotion, type PhoneChangeOptions } from "./phoneKit.js";

export const RecoverPageFocus = createContext<(() => void) | null>(null);

export function PhoneChange(
  options: PhoneChangeOptions &
    HTMLAttributes<HTMLDivElement> & {
      focusRef?: RefObject<HTMLElement | null>;
    },
) {
  const { value, announcement, focusRef, reveal, effect, appear, ...props } =
    options;
  // Mount the live region even before the first conditional error is defined.
  const hasStatus = "announcement" in options;
  const ref = useRef<HTMLDivElement>(null);
  const previous = useRef(appear ? undefined : value);
  const nav = useContext(NavigationContext);
  const speed = nav?.speed ?? 1;
  const active = nav?.active ?? true;
  const recover = useContext(RecoverPageFocus);
  const status = useRef<HTMLSpanElement>(null);
  const last = useRef(value);
  useBrowserLayoutEffect(() => {
    const changed = last.current !== value;
    last.current = value;
    if (!active || ref.current?.closest("[inert],[hidden]")) {
      status.current?.replaceChildren();
      return;
    }
    if (!changed) return;
    if (focusRef?.current) focusRef.current.focus();
    else recover?.();
    if (reveal && ref.current) revealElement(ref.current, "end");
    if (status.current) {
      // A new text node also announces repeated outcomes on distinct changes.
      status.current.replaceChildren(announcement ?? "");
    }
  }, [active, value, focusRef, recover, announcement, reveal]);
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
  return (
    <div ref={ref} {...props}>
      {props.children}
      {hasStatus && (
        <span
          role="status"
          aria-atomic="true"
          ref={status}
          style={{
            position: "absolute",
            width: 1,
            height: 1,
            overflow: "hidden",
            clipPath: "inset(50%)",
            whiteSpace: "nowrap",
          }}
        />
      )}
    </div>
  );
}
