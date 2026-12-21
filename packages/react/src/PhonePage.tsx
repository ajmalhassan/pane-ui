"use client";
import { NavigationContext } from "./phoneNavigation.js";
import { useContext, useRef, type HTMLAttributes, type RefObject } from "react";
import {
  useBrowserLayoutEffect,
  usePresence,
  watchMotion,
} from "./usePresence.js";
import {
  planPhoneMotion,
  phoneEase,
  phoneSample,
  type PhoneOptions,
  type PhoneRole,
  type PhoneTarget,
  type PhoneTrack,
} from "./phoneMotion.js";

export interface PhonePageProps
  extends HTMLAttributes<HTMLDivElement>,
    Omit<PhoneOptions, "leg"> {
  show: boolean;
  appear?: boolean;
  retainSpace?: boolean;
  direction?: "forward" | "backward";
  viewportRef?: RefObject<HTMLElement | null>;
  /** A local playback rate. Zero settles immediately. */
  speed?: number;
  onEntered?: () => void;
  onExited?: () => void;
}
export function PhonePart({
  part = "row",
  itemId,
  ...props
}: HTMLAttributes<HTMLDivElement> & { part?: PhoneRole; itemId?: string }) {
  return <div {...props} data-phone-part={part} data-phone-id={itemId} />;
}

function keyframes(track: PhoneTrack, rtl = false) {
  const { kind, camera, depth, pivot, originX, originY, angle, leg } = track;
  const entering = leg.endsWith("In");
  if (kind === "turn" || kind === "swing") {
    const transformOrigin = originX + "px " + originY + "px";
    const pose = (deg: number, opacity: number) => ({
      transformOrigin,
      opacity,
      transform: `perspective(${camera}px) translate3d(${-pivot}px,0,${-depth}px) rotateY(${deg}deg) translate3d(${pivot}px,0,${depth}px)`,
    });
    const rest = pose(0, 1);
    if (kind === "swing") return [pose(angle, 1), rest];
    const away = pose(angle, 0);
    const cut = { ...pose(angle, 1), offset: entering ? 0.001 : 0.999 };
    return entering ? [away, cut, rest] : [rest, cut, away];
  }
  const steps =
    kind === "label" || kind === "bar" || kind === "panel"
      ? Math.ceil(track.duration / 8)
      : kind === "drop"
        ? 30
        : kind === "swivel"
          ? 60
          : 1;
  const offsets =
    track.sequence?.offsets ??
    Array.from({ length: steps + 1 }, (_, i) => i / steps);
  return offsets.map((offset): Keyframe => {
    const { x, y, tilt, scale, scaleX, scaleY, opacity } = phoneSample(
      track,
      offset,
    );
    if (track.sequence)
      return {
        offset,
        opacity,
        transformOrigin: track.sequence.anchor
          ? rtl
            ? "right center"
            : "left center"
          : "center",
        transform: `translate3d(${rtl ? -x : x}px,${y}px,0) scale(${scale * scaleX},${scale * scaleY})`,
      };
    if (kind === "scrim") return { opacity };
    if (kind === "slide" || kind === "sheet")
      return { translate: x + "px " + y + "px" };
    return {
      opacity,
      transformOrigin:
        kind === "label" && leg.startsWith("forward")
          ? "left bottom"
          : "center",
      transform: `translateY(${y}px) rotateX(${tilt}deg) scale(${scale})`,
    };
  });
}

function easing(track: PhoneTrack) {
  const { kind, leg } = track;
  if (
    kind !== "turn" &&
    kind !== "swing" &&
    kind !== "slide" &&
    kind !== "sheet"
  )
    return "linear";
  const { exponent } = track;
  return (
    "linear(" +
    Array.from({ length: 33 }, (_, i) =>
      phoneEase(
        i / 32,
        exponent,
        kind === "sheet" || leg.endsWith("In"),
      ).toFixed(4),
    ).join(",") +
    ")"
  );
}

function targets(root: HTMLElement, viewport: HTMLElement) {
  const frame = viewport.getBoundingClientRect();
  // CSS transforms can scale a whole phone within an example or device frame.
  const scale =
    frame.width && viewport.offsetWidth
      ? frame.width / viewport.offsetWidth
      : 1;
  const nodes = new Map<string, HTMLElement>([["", root]]);
  const parts: PhoneTarget[] = [];
  for (const node of root.querySelectorAll<HTMLElement>("[data-phone-part]")) {
    if (
      node.closest("[data-phone-page]") !== root ||
      node.parentElement
        ?.closest("[data-phone-part]")
        ?.closest("[data-phone-page]") === root
    )
      continue;
    if (node.checkVisibility?.({ visibilityProperty: true }) === false)
      continue;
    const r = node.getBoundingClientRect();
    const id = node.dataset.phoneId || "#" + nodes.size;
    if (nodes.has(id)) continue;
    nodes.set(id, node);
    parts.push({
      id,
      role: node.dataset.phonePart as PhoneRole,
      x: (r.left - frame.left) / scale,
      y: (r.top - frame.top) / scale,
      width: r.width / scale,
      height: r.height / scale,
    });
  }
  return {
    nodes,
    parts,
    screen: { width: frame.width / scale, height: frame.height / scale },
  };
}

/** Mount on the completed tile exit. Only animations created here are cancelled. */
export function PhonePage({
  show,
  appear = false,
  retainSpace = false,
  direction = "forward",
  preset = "auto",
  selectedId,
  version,
  continuum,
  transition,
  viewportRef,
  speed: playbackRate,
  onEntered,
  onExited,
  className,
  children,
  ...props
}: PhonePageProps) {
  const inherited = useContext(NavigationContext)?.speed;
  const speed = playbackRate ?? inherited ?? 1;
  const ref = useRef<HTMLDivElement>(null);
  const snapshots = useRef(new Map<HTMLElement, Keyframe>());
  const [phase, finish] = usePresence(show, appear, onEntered, onExited);
  useBrowserLayoutEffect(() => {
    const root = ref.current;
    if (!root || !(phase === "entering" || phase === "exiting")) return;
    let current = true,
      done = false;
    const animations: Animation[] = [];
    const settle = () => {
      if (!current || done) return;
      done = true;
      snapshots.current.clear();
      finish(show);
    };
    const motion = watchMotion(settle);
    const viewport =
      viewportRef?.current ??
      root.closest<HTMLElement>("[data-phone-viewport],[data-start-pager]") ??
      root;
    if (
      props.hidden ||
      motion.skip ||
      !(speed > 0 && Number.isFinite(speed)) ||
      !root.animate
    )
      settle();
    else {
      const leg =
        direction === "forward"
          ? show
            ? "forwardIn"
            : "forwardOut"
          : show
            ? "backwardIn"
            : "backwardOut";
      const { nodes, parts, screen } = targets(root, viewport);
      const { tracks } = planPhoneMotion(screen, parts, {
        leg,
        preset,
        version,
        selectedId,
        continuum,
        transition,
      });
      const rtl =
        tracks.some((t) => t.sequence) &&
        getComputedStyle(root).direction === "rtl";
      for (const track of tracks) {
        const row = nodes.get(track.id)!;
        const label =
          (track.kind === "label" || track.sequence?.anchor) &&
          (leg === "forwardOut" || leg === "backwardIn")
            ? row.querySelector<HTMLElement>("[data-phone-label]")
            : null;
        const el = label ?? row;
        const sampled = snapshots.current.get(el);
        const frames = keyframes(track, rtl);
        try {
          if (label && leg === "forwardOut") {
            // Keep the name separate from the thumbnail, date and message preview.
            for (
              let branch: HTMLElement | null = label;
              branch && branch !== row;
              branch = branch.parentElement
            ) {
              for (const sibling of branch.parentElement?.children ?? []) {
                if (sibling !== branch && sibling instanceof HTMLElement)
                  animations.push(
                    sibling.animate([{ opacity: 1 }, { opacity: 0 }], {
                      duration: (track.sequence ? 14 : 140) / speed,
                      delay: track.delay / speed,
                      fill: "forwards",
                    }),
                  );
              }
            }
          } else if (label && leg === "backwardIn" && track.sequence) {
            animations.push(
              row.animate([{ opacity: 0 }, { opacity: 1 }], {
                duration: 133 / speed,
                fill: "both",
              }),
            );
          } else if (label && leg === "backwardIn") {
            const turn: PhoneTrack = {
              ...track,
              kind: "turn",
              duration: version === "8.0" ? 168 : 144,
            };
            animations.push(
              row.animate(keyframes(turn), {
                fill: "both",
                duration: turn.duration / speed,
                delay: turn.delay / speed,
                easing: easing(turn),
              }),
            );
          }
          animations.push(
            el.animate(
              sampled ? [sampled, frames[frames.length - 1]] : frames,
              {
                fill: "both",
                duration: track.duration / speed,
                delay: sampled ? 0 : track.delay / speed,
                easing: easing(track),
              },
            ),
          );
        } catch {
          /* Incomplete animation support must not strand navigation. */
        }
      }
      snapshots.current.clear();
      if (animations.length)
        void Promise.all(
          animations.map((a) => a.finished.catch(() => undefined)),
        ).then(settle);
      else settle();
    }
    return () => {
      current = false;
      motion.dispose();
      if (!done)
        for (const a of animations) {
          // Strict Mode can replay setup before the first frame. No pose was
          // displayed yet, so preserve the stagger on the replacement run.
          if (!a.currentTime) continue;
          const node = (a.effect as KeyframeEffect)?.target;
          if (!(node instanceof HTMLElement)) continue;
          const { transform, transformOrigin, opacity, translate } =
            getComputedStyle(node);
          snapshots.current.set(node, {
            transform,
            transformOrigin,
            opacity,
            translate,
          });
        }
      for (const a of animations) a.cancel();
    };
  }, [
    phase,
    finish,
    show,
    props.hidden,
    preset,
    direction,
    selectedId,
    version,
    continuum,
    transition,
    speed,
    viewportRef,
  ]);
  const exited = phase === "exited";
  return (
    <div
      {...props}
      ref={ref}
      data-phone-page=""
      data-preset={preset}
      data-state={phase}
      data-direction={direction}
      className={["wp-transition", className].filter(Boolean).join(" ")}
      hidden={props.hidden || (exited && !retainSpace)}
      style={
        exited && retainSpace
          ? { ...props.style, visibility: "hidden" }
          : props.style
      }
      inert={!show || props.inert}
      aria-hidden={!show || props["aria-hidden"]}
    >
      {(!exited || retainSpace) && children}
    </div>
  );
}
