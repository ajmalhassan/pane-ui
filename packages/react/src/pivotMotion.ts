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
  return slideViews(
    root,
    previous,
    next,
    sign,
    duration,
    settle,
    interrupted,
    vertical,
    from,
    to,
  );
}
