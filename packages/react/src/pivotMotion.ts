import { slideViews, type SlideSnapshot } from "./slideViews.js";
// Use the committed DOM order, including controlled changes and reordered tabs.
export function slidePanels(
  from: HTMLButtonElement,
  to: HTMLButtonElement,
  orientation: "horizontal" | "vertical",
  dir: "ltr" | "rtl",
  duration: number,
  settle: () => void,
  interrupted: SlideSnapshot,
) {
  const tree = to.getRootNode() as Document | ShadowRoot;
  const panel = (tab: HTMLButtonElement) =>
    tree.getElementById(tab.getAttribute("aria-controls")!);
  const previous = panel(from);
  const next = panel(to);
  const root = to.closest<HTMLElement>(".wp-pivot");
  if (
    !previous ||
    !next ||
    previous.hidden ||
    next.hidden ||
    !root ||
    !next.animate
  ) {
    settle();
    return;
  }
  const vertical = orientation === "vertical";
  const sign =
    (from.compareDocumentPosition(to) & 4 ? 1 : -1) *
    (!vertical && dir === "rtl" ? -1 : 1);
  // Read the line in tab-strip coordinates before writing animation styles.
  // Carry the displayed width and position even across a third selection.
  const bounds = (tab: HTMLButtonElement) => [
    tab.offsetLeft,
    tab.offsetTop + tab.offsetHeight,
    tab.offsetWidth,
  ];
  const origin = interrupted.current?.line ?? bounds(from);
  const target = bounds(to);
  const [x, y, width] = origin;
  const line = to.querySelector(".wp-pivot-line");
  return slideViews(
    root,
    previous,
    next,
    sign,
    duration,
    settle,
    interrupted,
    vertical,
    (timing) =>
      target[2]
        ? line?.animate(
            {
              transform: [
                `translate(${x - target[0]}px,${y - target[1]}px) scaleX(${width / target[2]})`,
                "none",
              ],
            },
            timing,
          )
        : undefined,
    (progress) => origin.map((v, i) => v + (target[i] - v) * progress),
  );
}
