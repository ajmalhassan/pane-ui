import { useState } from "react";
import type { NavigationItem } from "./Navigation.js";

// A drag preview can be cancelled. Only committed selections are retained.
// Forget removed ids immediately so a replacement starts with fresh state.
export function usePanels(
  items: readonly NavigationItem[],
  selected: NavigationItem | undefined,
  retain = false,
  neighbor?: NavigationItem,
) {
  const [visited, setVisited] = useState<string[]>([]);
  if (!retain) {
    if (visited.length) setVisited([]);
    return neighbor ? [neighbor, selected] : [selected];
  }
  const kept = items.filter(
    (item) => item === selected || visited.includes(item.id),
  );
  if (
    kept.length !== visited.length ||
    kept.some((item, i) => item.id !== visited[i])
  ) {
    setVisited(kept.map((item) => item.id));
  }
  return neighbor && !kept.includes(neighbor) ? [neighbor, ...kept] : kept;
}
