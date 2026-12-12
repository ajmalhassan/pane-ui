export type SlideSnapshot = {
  current: { from: HTMLElement; progress: number } | null;
};

/** The two surfaces, optional tab indicator and viewport share a single timeline. */
export function slideViews(
  root: HTMLElement,
  previous: HTMLElement,
  next: HTMLElement,
  sign: number,
  duration: number,
  settle: () => void,
  interrupted: SlideSnapshot,
  vertical = false,
  from?: HTMLButtonElement,
  to?: HTMLButtonElement,
) {
  // Resolve the outgoing inset before reading either height. Otherwise an
  // absolute panel can shrink to its content and measure at the wrong width.
  previous.style.setProperty("--wp-slide-top", next.offsetTop + "px");
  const height = next.offsetHeight;
  const delta = previous.offsetHeight - height;
  // The upper panel's own height is the vertical separation. This also
  // keeps unequal panels adjacent when returning to a shorter view.
  const stride = vertical
    ? sign > 0
      ? previous.offsetHeight
      : height
    : next.offsetWidth + Math.min(32, next.offsetWidth * 0.055);
  // Clip the part crossing above the list for vertical travel.
  const frame = (distance: number) => ({
    transform: `translate${vertical ? "Y" : "X"}(${distance}px)`,
    ...(vertical && { clipPath: `inset(${Math.max(0, -distance)}px 0 0)` }),
  });
  // On a quick return the new start is the last painted frame in reverse.
  const fraction =
    interrupted.current?.from === next ? interrupted.current.progress : 1;
  interrupted.current = null;
  const timing: KeyframeAnimationOptions = {
    duration: duration * Math.sqrt(fraction),
    easing: "cubic-bezier(0.32, 0.08, 0.2, 1)",
    fill: "both",
  };
  const tracks: Animation[] = [];
  let live = true;
  let complete = false;
  const done = () => {
    complete = true;
    if (live) settle();
  };
  try {
    const travel = sign * stride;
    tracks.push(
      previous.animate(
        [frame(-travel * (1 - fraction)), frame(-travel)],
        timing,
      ),
    );
    tracks.push(next.animate([frame(travel * fraction), frame(0)], timing));
    if (delta) {
      const end = root.offsetHeight;
      tracks.push(
        root.animate(
          { height: [end + delta * fraction + "px", end + "px"] },
          timing,
        ),
      );
    }
    const line = to?.querySelector(".wp-pivot-line");
    if (line && to && from && to.offsetWidth) {
      const x = from.offsetLeft - to.offsetLeft;
      const y =
        from.offsetTop + from.offsetHeight - to.offsetTop - to.offsetHeight;
      tracks.push(
        line.animate(
          {
            transform: [
              `translate(${x * fraction}px,${y * fraction}px) scaleX(${1 + (from.offsetWidth / to.offsetWidth - 1) * fraction})`,
              "none",
            ],
          },
          timing,
        ),
      );
    }
    void Promise.all(tracks.map((track) => track.finished)).then(done, done);
  } catch {
    done();
  }
  return () => {
    if (!complete) {
      const p = tracks[0].effect?.getComputedTiming().progress ?? 1;
      interrupted.current = {
        from: previous,
        progress: 1 - fraction * (1 - p),
      };
    }
    live = false;
    previous.style.removeProperty("--wp-slide-top");
    tracks.forEach((track) => track.cancel());
  };
}
