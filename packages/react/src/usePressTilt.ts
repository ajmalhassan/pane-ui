"use client";
import {
  useEffect,
  useRef,
  type HTMLAttributes,
  type PointerEvent,
} from "react";

/** Shared contact-point math for native buttons and anchors; never captures touch scrolling. */
export function usePressTilt<T extends HTMLElement>(
  props: HTMLAttributes<T>,
  disabled = false,
) {
  // A catalogue can have hundreds of buttons. Only a tilted control
  // needs to listen for release outside its bounds or a motion change.
  const release = useRef<(() => void) | null>(null);
  const box = useRef<DOMRect | null>(null);
  const clear = () => {
    release.current?.();
    release.current = null;
    box.current = null;
  };
  useEffect(() => clear, [disabled]);
  const write = (event: PointerEvent<T>, fresh: boolean) => {
    if (disabled || event.defaultPrevented) return;
    if (!release.current) {
      const node = event.currentTarget;
      const media = window.matchMedia?.("(prefers-reduced-motion: reduce)");
      if (media?.matches) return;
      media?.addEventListener?.("change", clear);
      window.addEventListener("pointerup", clear);
      window.addEventListener("pointercancel", clear);
      window.addEventListener("blur", clear);
      release.current = () => {
        media?.removeEventListener?.("change", clear);
        window.removeEventListener("pointerup", clear);
        window.removeEventListener("pointercancel", clear);
        window.removeEventListener("blur", clear);
        node.style.removeProperty("--wp-press-rotate-x");
        node.style.removeProperty("--wp-press-rotate-y");
      };
    }
    const bounds =
      fresh || !box.current
        ? event.currentTarget.getBoundingClientRect()
        : box.current;
    box.current = bounds;
    if (!bounds.width || !bounds.height) return;
    const x = Math.max(
      -0.5,
      Math.min(0.5, (event.clientX - bounds.left) / bounds.width - 0.5),
    );
    const y = Math.max(
      -0.5,
      Math.min(0.5, (event.clientY - bounds.top) / bounds.height - 0.5),
    );
    event.currentTarget.style.setProperty(
      "--wp-press-rotate-x",
      `${-y * 4}deg`,
    );
    event.currentTarget.style.setProperty("--wp-press-rotate-y", `${x * 4}deg`);
  };
  return {
    onPointerDown(event: PointerEvent<T>) {
      props.onPointerDown?.(event);
      if (event.button === 0) write(event, true);
    },
    onPointerMove(event: PointerEvent<T>) {
      props.onPointerMove?.(event);
      if (event.pointerType !== "touch") write(event, false);
    },
    onPointerUp(event: PointerEvent<T>) {
      props.onPointerUp?.(event);
      clear();
    },
    onPointerCancel(event: PointerEvent<T>) {
      props.onPointerCancel?.(event);
      clear();
    },
    onPointerLeave(event: PointerEvent<T>) {
      props.onPointerLeave?.(event);
      clear();
    },
    onLostPointerCapture(event: PointerEvent<T>) {
      props.onLostPointerCapture?.(event);
      clear();
    },
  };
}
