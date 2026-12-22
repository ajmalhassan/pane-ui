// Compare committed boards only. Hidden updates can arrive before the return.
export function createTileTracker() {
  let visible: Set<string> | undefined;
  let away = false;
  return <T extends { id: string }>(show: boolean, items: readonly T[]) => {
    if (!show) {
      away = true;
      return;
    }
    const before = visible;
    const added = away && before && items.find((item) => !before.has(item.id));
    visible = new Set(items.map((item) => item.id));
    away = false;
    return added || undefined;
  };
}

// Keep a visible target still. For oversized tiles show the label at the top,
// for a recovery panel show the action at the end.
export function revealOffset(
  current: number,
  viewport: number,
  top: number,
  height: number,
  edge: "first" | "tile" | "end",
) {
  const end = top + height - viewport;
  if (edge === "first" && end <= 0) return 0;
  if (height > viewport) return Math.max(0, edge === "end" ? end : top);
  return Math.max(0, Math.min(top, Math.max(current, end)));
}
