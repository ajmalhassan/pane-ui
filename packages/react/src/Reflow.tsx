"use client";
import {
  Component,
  forwardRef,
  createRef,
  useImperativeHandle,
  useRef,
  type ComponentPropsWithoutRef,
} from "react";
import { useEnvironment } from "./useEnvironment.js";

export interface ReflowProps extends ComponentPropsWithoutRef<"div"> {
  /** Move marked items to their new layout in milliseconds. Zero disables motion. @default 240 */
  duration?: number;
  /** Easing for layout changes and drops. */
  easing?: string;
  /** Duration for a released data-dragging item in milliseconds. */
  settleDuration?: number;
}
type Box = {
  dragging: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
};
type Snapshot = Map<string, Box>;

// Capture immediately before React mutates the DOM. Cached post-render rectangles
// become stale on scroll, zoom, responsive changes and interrupted animations.
class Layout extends Component<
  ReflowProps,
  Record<string, never>,
  Snapshot | null
> {
  node = createRef<HTMLDivElement>();
  active = new Map<Element, Animation>();

  measure() {
    const root = this.node.current!;
    const origin = root.getBoundingClientRect();
    const items = new Map<string, { element: Element; box: Box }>();
    for (const element of root.querySelectorAll("[data-reflow]")) {
      if (element.closest("[data-reflow-root]") !== root) continue;
      const { x, y, width, height } = element.getBoundingClientRect();
      if (width && height)
        items.set(element.getAttribute("data-reflow")!, {
          element,
          box: {
            dragging: element.hasAttribute("data-dragging"),
            x: x - origin.x,
            y: y - origin.y,
            width,
            height,
          },
        });
    }
    return items;
  }
  getSnapshotBeforeUpdate() {
    if (!this.props.duration || !this.node.current?.animate) return null;
    return new Map(Array.from(this.measure(), ([id, { box }]) => [id, box]));
  }
  stop() {
    this.active.forEach((animation) => animation.cancel());
    this.active.clear();
  }
  componentWillUnmount() {
    this.stop();
  }
  componentDidUpdate(
    _old: ReflowProps,
    _state: unknown,
    before: Snapshot | null,
  ) {
    if (!before) {
      this.stop();
      return;
    }
    // A normal state update during travel must not restart a settled destination.
    const current = this.measure();
    if (
      current.size === before.size &&
      [...current].every(([id, { box }]) => {
        const from = before.get(id);
        return (
          from &&
          from.x === box.x &&
          from.y === box.y &&
          from.width === box.width &&
          from.height === box.height
        );
      })
    )
      return;
    const {
      duration,
      settleDuration = duration,
      easing = "cubic-bezier(.2,.7,.25,1)",
    } = this.props;
    const inFlight = this.active.size > 0;
    this.stop();
    const destinations = inFlight ? this.measure() : current;
    for (const [id, { element, box }] of destinations) {
      const from = before.get(id);
      // A nested Transition may already own the appearance of a new item.
      if (!from && element.getAttribute("data-reflow-enter") === "none")
        continue;
      const x = from ? from.x - box.x : 0,
        y = from ? from.y - box.y : 12;
      if (
        from &&
        !x &&
        !y &&
        from.width === box.width &&
        from.height === box.height
      )
        continue;
      try {
        const start = from
          ? {
              transformOrigin: "top left",
              transform: `translate(${x}px,${y}px) scale(${from.width / box.width},${from.height / box.height})`,
            }
          : { opacity: 0, transform: "translateY(12px)" };
        const animation = element.animate(
          [start, { transform: "none", transformOrigin: "top left" }],
          {
            duration:
              from?.dragging && !box.dragging ? settleDuration : duration,
            easing,
          },
        );
        this.active.set(element, animation);
        const release = () => {
          if (this.active.get(element) === animation)
            this.active.delete(element);
        };
        void animation.finished.then(release, release);
      } catch {
        /* Unsupported effects leave the committed layout in place. */
      }
    }
  }
  render() {
    const {
      duration: _,
      easing: _easing,
      settleDuration: _settle,
      ...props
    } = this.props;
    return <div {...props} data-reflow-root="" ref={this.node} />;
  }
}

/** Animate changed layout on a parent render. Give each moving descendant a stable unique data-reflow string. */
export const Reflow = forwardRef<HTMLDivElement, ReflowProps>(function Reflow(
  { duration = 240, ...props },
  ref,
) {
  const layout = useRef<Layout>(null);
  const { hidden, reduced } = useEnvironment();
  useImperativeHandle(ref, () => layout.current!.node.current!, []);
  return (
    <Layout
      {...props}
      ref={layout}
      duration={
        hidden || reduced || props.hidden || !Number.isFinite(duration)
          ? 0
          : Math.max(0, duration)
      }
    />
  );
});
