import { revealOffset } from "./tileReveal.js";

export function revealElement(
  node: HTMLElement,
  edge: "first" | "tile" | "end",
  viewport?: HTMLElement | null,
) {
  const pane = viewport ?? node.closest<HTMLElement>(".wp-phone-scroll");
  if (!pane?.clientHeight || node.closest(".wp-phone-end")) return;
  const rect = node.getBoundingClientRect();
  const top = rect.top - pane.getBoundingClientRect().top + pane.scrollTop;
  const next = revealOffset(
    pane.scrollTop,
    pane.clientHeight,
    top,
    rect.height,
    edge,
  );
  if (next !== pane.scrollTop) pane.scrollTop = next;
}
