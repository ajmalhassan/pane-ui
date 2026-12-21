import { planStartWave, waveEase } from "./startWave.js";

/** Pass as the mode of a TileSequence, TileBoard or TileHub. */
export function startWave(
  root: HTMLElement,
  tiles: ReadonlyMap<string, HTMLDivElement>,
  selectedId: string | undefined,
  entering: boolean,
  viewport?: HTMLElement | null,
  duration?: number,
  version?: "8.0" | "8.1",
) {
  const bounds = (
    viewport ?? root.closest("[data-start-pager],[data-phone-viewport]")
  )?.getBoundingClientRect() ?? {
    left: 0,
    top: 0,
    width: window.innerWidth,
    height: window.innerHeight,
  };
  const rects = Array.from(tiles, ([id, node]) => {
    const { left, top, width, height } = node.getBoundingClientRect();
    return { id, x: left - bounds.left, y: top - bounds.top, width, height };
  });
  // Non-layout renderers can still use ordinary sequence presence.
  if (!rects.some((r) => r.width && r.height)) return;
  const { camera, pivot, depth, tracks, length, exponent, angle } =
    planStartWave(bounds, rects, selectedId, entering, version);
  const transform = (a: number) =>
    `perspective(${camera}px) translate3d(${-pivot}px,0,${-depth}px) rotateY(${a}deg) translate3d(${pivot}px,0,${depth}px)`;
  const curve = Array.from({ length: 33 }, (_, i) =>
    (entering
      ? 1 - waveEase(1 - i / 32, exponent)
      : waveEase(i / 32, exponent)
    ).toFixed(4),
  );
  const easing = "linear(" + curve.join(",") + ")";
  const hidden = transform(angle);
  const rest = transform(0);
  const ms = Number.isFinite(duration) ? duration : length;
  return (node: HTMLDivElement, id: string, sampled?: Keyframe) => {
    const track = tracks.get(id);
    if (!track && !sampled) return;
    const transformOrigin =
      sampled?.transformOrigin ??
      (track && `${track.originX}px ${track.originY}px`);
    const end = {
      transformOrigin,
      transform: entering ? rest : hidden,
      opacity: entering ? 1 : 0,
    };
    const frames: Keyframe[] = sampled
      ? [sampled, end]
      : [
          {
            transformOrigin,
            transform: entering ? hidden : rest,
            opacity: entering ? 0 : 1,
          },
          // Keep the tile opaque for the whole turn, then cut to the next surface.
          {
            transformOrigin,
            transform: hidden,
            opacity: 1,
            offset: entering ? 0.001 : 0.999,
          },
          end,
        ];
    return node.animate(frames, {
      duration: ms,
      delay: sampled ? 0 : track?.delay,
      easing,
      fill: "both",
    });
  };
}
