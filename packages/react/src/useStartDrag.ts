import { useLayoutEffect, useRef, type RefObject } from "react";
import { tileMotion, trackTileDrag } from "./launcherModel.js";
import type { useLauncher } from "./useLauncher.js";

type Cell = {
  node: HTMLElement;
  left: number;
  top: number;
  animation?: Animation;
};
type Drag = {
  id: string;
  pointer: number;
  lower: boolean;
  half: number;
  grid: HTMLElement;
  paint: () => void;
  track: ReturnType<typeof trackTileDrag>;
};
type Model = Pick<
  ReturnType<typeof useLauncher>,
  "visible" | "moving" | "release" | "lift" | "shift" | "nav"
>;
const translate = (x: number, y: number) => x + "px " + y + "px";

export function useStartDrag(
  root: RefObject<HTMLElement | null>,
  model: Model,
) {
  const { visible, moving, lift, shift, release, nav } = model;
  const active = useRef<Drag | null>(null);
  const cells = useRef(new Map<string, Cell>());
  const commit = useRef(release);
  useLayoutEffect(() => {
    commit.current = release;
  });
  function begin(
    id: string,
    pointer: number,
    x: number,
    y: number,
    columns: number,
  ) {
    const cell = cells.current.get(id);
    const grid = cell?.node.parentElement;
    const pane = grid?.closest<HTMLElement>('[data-pane="start"]');
    if (!grid || !pane || !cell || !grid.isConnected || !lift(id)) return;
    try {
      grid.setPointerCapture(pointer);
    } catch {
      // A system gesture can end the pointer while the hold timer fires.
      commit.current(false);
      return;
    }
    const rect = grid.getBoundingClientRect(),
      style = getComputedStyle(grid);
    const pitch = (rect.width + parseFloat(style.columnGap)) / columns;
    const bounds = pane.getBoundingClientRect();
    let left = cell.left,
      top = cell.top;
    function paint() {
      const item = cells.current.get(id);
      if (item)
        item.node.style.translate = translate(left - item.left, top - item.top);
    }
    const track = trackTileDrag(
      x,
      y,
      pitch,
      style.direction === "rtl",
      {
        scroll: pane.scrollTop,
        max: pane.scrollHeight - pane.clientHeight,
        top: bounds.top,
        height: bounds.height,
      },
      (offset) => {
        pane.scrollTop = offset;
      },
      (dx, dy) => {
        left = cell.left + dx;
        top = cell.top + dy;
        paint();
      },
      shift,
    );
    active.current = {
      id,
      pointer,
      grid,
      paint,
      track,
      half: bounds.top + bounds.height / 2,
      lower: y > bounds.top + bounds.height / 2,
    };
  }
  function stop() {
    const drag = active.current;
    if (!drag) return;
    active.current = null;
    drag.track.stop();
    if (drag.grid.hasPointerCapture(drag.pointer))
      drag.grid.releasePointerCapture(drag.pointer);
  }
  useLayoutEffect(() => {
    const node = root.current!;
    function finish(save: boolean) {
      if (!active.current) return;
      const lower = active.current.lower;
      stop();
      commit.current(save, lower);
    }
    function move(e: PointerEvent) {
      const drag = active.current;
      if (drag?.pointer === e.pointerId) {
        drag.lower = e.clientY > drag.half;
        drag.track.move(e.clientX, e.clientY);
      }
    }
    function up(e: PointerEvent) {
      if (active.current?.pointer === e.pointerId) finish(true);
    }
    function cancel() {
      finish(false);
    }
    function visibility() {
      if (document.hidden) cancel();
    }
    function captureLost(e: PointerEvent) {
      if (e.target === active.current?.grid) cancel();
    }
    function block(e: TouchEvent) {
      if (active.current && e.cancelable) e.preventDefault();
    }
    window.addEventListener("pointermove", move, true);
    window.addEventListener("pointerup", up, true);
    window.addEventListener("pointerdown", cancel, true);
    window.addEventListener("pointercancel", cancel, true);
    window.addEventListener("blur", cancel);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("resize", cancel);
    node.addEventListener("lostpointercapture", captureLost);
    node.addEventListener("touchmove", block, { passive: false });
    return () => {
      stop();
      window.removeEventListener("pointermove", move, true);
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointerdown", cancel, true);
      window.removeEventListener("pointercancel", cancel, true);
      window.removeEventListener("blur", cancel);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("resize", cancel);
      node.removeEventListener("lostpointercapture", captureLost);
      node.removeEventListener("touchmove", block);
    };
  }, [root]);

  // Read all grid positions before writing transforms. Interrupted moves start
  // at their current rendered position, including a partially completed settle.
  useLayoutEffect(() => {
    if (!moving) stop();
    const previous = cells.current;
    const next = new Map<string, Cell>();
    const moves: Array<() => void> = [];
    const animate =
      (nav.speed ?? 1) > 0 &&
      !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    root.current
      ?.querySelectorAll<HTMLElement>("[data-launch-id]")
      .forEach((button) => {
        const id = button.dataset.launchId!;
        const node = button.parentElement!;
        const left = node.offsetLeft,
          top = node.offsetTop;
        const cell: Cell = { node, left, top };
        next.set(id, cell);
        const before = previous.get(id);
        if (!before || before.node !== node) return;
        const dropping = !!node.style.translate;
        if (
          moving !== id &&
          !dropping &&
          before.left === left &&
          before.top === top
        ) {
          cell.animation = before.animation;
          return;
        }
        const delta =
          dropping || before.animation?.playState === "running"
            ? getComputedStyle(node).translate.split(" ").map(parseFloat)
            : [];
        const from = translate(
          before.left - left + (delta[0] || 0),
          before.top - top + (delta[1] || 0),
        );
        moves.push(() => {
          before.animation?.cancel();
          node.style.zIndex = moving === id ? "2" : "";
          node.style.translate = "";
          if (moving !== id && animate && from !== "0px 0px") {
            cell.animation = node.animate(
              [{ translate: from }, { translate: "0px 0px" }],
              {
                duration:
                  (dropping ? tileMotion.settle : tileMotion.reflow) /
                  (nav.speed ?? 1),
                easing: "cubic-bezier(" + tileMotion.easing.join(",") + ")",
              },
            );
          }
        });
      });
    cells.current = next;
    moves.forEach((write) => write());
    active.current?.paint();
  }, [visible, moving, root, nav.speed]);
  return begin;
}
