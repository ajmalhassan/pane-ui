"use client";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import type { TileEditAction, TileLayout } from "./TileEditor.js";

interface DragOptions {
  root: RefObject<HTMLDivElement | null>;
  layout: TileLayout;
  editing: boolean;
  hold?: number;
  select: (id: string) => void;
  begin: (id: string) => void;
  onEdit: (action: TileEditAction) => void;
}

const slop = 8;

export function useTileDrag(options: DragOptions) {
  const latest = useRef(options);
  const active = useRef<{ cancel: () => void; sync: () => void } | null>(null);
  const suppressClick = useRef(false);
  const [preview, setPreview] = useState<{ id: string; index: number } | null>(
    null,
  );
  useLayoutEffect(() => {
    latest.current = options;
    active.current?.sync();
  });
  useEffect(() => () => active.current?.cancel(), []);

  function start(event: ReactPointerEvent<HTMLElement>, id: string) {
    if (active.current || event.button !== 0 || !event.isPrimary) return;
    suppressClick.current = false;
    const { pointerId, clientX, clientY, currentTarget: button } = event;
    const { layout, editing, root } = options;
    const board = root.current!;
    let source = button.closest<HTMLElement>("[data-reflow]")!;
    let armed = editing;
    let moving = false;
    let x = clientX,
      y = clientY;
    let target: number | undefined;
    let frame = 0;
    const controller = new AbortController();
    const { signal } = controller;
    const timer = window.setTimeout(() => {
      if (armed) return;
      armed = suppressClick.current = true;
      latest.current.begin(id);
    }, options.hold ?? 450);

    // Use the original hit rectangles throughout a drag. Testing the moving
    // neighbors would switch the target back and forth under a stationary hand.
    const origin = board.getBoundingClientRect();
    const boxes = Array.from(
      board.querySelectorAll<HTMLElement>(".wp-edit-item"),
      (el) => el.getBoundingClientRect(),
    );
    const from = source.getBoundingClientRect();
    // Rebase after each grid change. Between changes, following the hand
    // needs only one style write and never restarts a neighbor's travel.
    let offsetX = 0,
      offsetY = 0;
    function place() {
      source.style.setProperty(
        "--wp-drag",
        x - clientX + offsetX + "px " + (y - clientY + offsetY) + "px",
      );
    }
    function hit() {
      const rect = board.getBoundingClientRect();
      const px = x - rect.x + origin.x,
        py = y - rect.y + origin.y;
      return boxes.findIndex(
        (box) =>
          px >= box.left &&
          px <= box.right &&
          py >= box.top &&
          py <= box.bottom,
      );
    }
    function update() {
      const index = hit();
      place();
      // Crossing the gutter between tiles shouldn't send every neighbor home.
      if (target === undefined || (index >= 0 && index !== target)) {
        target = index;
        setPreview({ id, index });
      }
    }
    function scroll() {
      const edge = 48;
      const speed =
        y < edge ? y - edge : Math.max(0, y - window.innerHeight + edge);
      if (speed && x >= 0 && x <= window.innerWidth) {
        const top = window.scrollY;
        window.scrollBy({
          top: Math.sign(speed) * Math.min(14, Math.ceil(Math.abs(speed) / 3)),
          behavior: "instant",
        });
        if (top !== window.scrollY) {
          offsetY += window.scrollY - top;
          update();
        }
      }
      frame = requestAnimationFrame(scroll);
    }
    function move(e: PointerEvent) {
      if (pointerId !== e.pointerId) return;
      x = e.clientX;
      y = e.clientY;
      if (!moving) {
        if (Math.hypot(x - clientX, y - clientY) < slop) return;
        suppressClick.current = true;
        if (!armed) return cancel();
        moving = true;
        latest.current.select(id);
        board.setPointerCapture?.(pointerId);
        frame = requestAnimationFrame(scroll);
      }
      update();
    }
    function cancel() {
      clearTimeout(timer);
      if (frame) cancelAnimationFrame(frame);
      controller.abort();
      active.current = null;
      if (moving) setPreview(null);
    }
    function up(e: PointerEvent) {
      if (pointerId !== e.pointerId) return;
      x = e.clientX;
      y = e.clientY;
      cancel();
      if (!moving) return;
      const index = hit();
      if (index >= 0 && layout[index]?.id !== id)
        latest.current.onEdit({ type: "reorder", id, index });
    }
    function abort(e: PointerEvent) {
      if (e.pointerId === pointerId) cancel();
    }
    active.current = {
      cancel,
      sync() {
        const current = latest.current.layout;
        // A cross-section move reparents the slot. Capture stays on the root.
        if (moving && !source.isConnected)
          source =
            board.querySelector<HTMLElement>("[data-dragging]") ?? source;
        if (
          !source.isConnected ||
          (armed && !latest.current.editing) ||
          (layout !== current &&
            (layout.length !== current.length ||
              layout.some(
                ({ id, span }, i) =>
                  id !== current[i].id ||
                  span.columns !== current[i].span.columns ||
                  span.rows !== current[i].span.rows,
              )))
        )
          return cancel();
        if (!moving) return;
        source.getAnimations?.().forEach((animation) => animation.cancel());
        source.style.removeProperty("--wp-drag");
        const slot = source.getBoundingClientRect();
        offsetX = from.x - slot.x;
        offsetY = from.y - slot.y;
        place();
      },
    };
    window.addEventListener("pointermove", move, { signal });
    window.addEventListener("pointerup", up, { signal });
    window.addEventListener("pointercancel", abort, { signal });
    // Ignore the child's implicit capture ending when the board takes over.
    board.addEventListener(
      "lostpointercapture",
      (e) => {
        if (e.target === board && e instanceof PointerEvent) abort(e);
      },
      { signal },
    );
    window.addEventListener("blur", cancel, { signal });
    window.addEventListener("resize", cancel, { signal });
    document.addEventListener("visibilitychange", cancel, { signal });
    // Touch events keep targeting the original element even after React
    // detaches it on a section change. They then stop bubbling to window.
    const touchTarget = event.target instanceof Element ? event.target : button;
    touchTarget.addEventListener(
      "touchmove",
      (e) => {
        if (armed && (e as TouchEvent).touches.length === 1 && e.cancelable)
          e.preventDefault();
      },
      { passive: false, signal },
    );
    window.addEventListener(
      "keydown",
      (e) => {
        if (e.key !== "Escape") return;
        if (moving) {
          e.stopPropagation();
          e.preventDefault();
        }
        suppressClick.current = true;
        cancel();
      },
      { capture: true, signal },
    );
  }

  return { start, preview, suppressClick };
}
