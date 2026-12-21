import { useRef, useState } from "react";
import {
  applyTileEdit,
  restoreTileLayout,
  type TileEditorTile,
  type TileEditAction,
  type TileLayout,
} from "./TileEditor.generated.js";

export interface TileLayoutOptions {
  tiles: readonly TileEditorTile[];
  initialLayout: TileLayout;
  /** Factory defaults when initialLayout is a restored snapshot. */
  resetLayout?: TileLayout;
  onLayoutChange?: (layout: TileLayout) => void;
}

function snapshot(value: TileLayout, tiles: readonly TileEditorTile[]) {
  const layout = restoreTileLayout(value, tiles);
  if (!layout) throw new Error("Tile layout does not match the catalog.");
  return layout;
}

/** Mount once per document. Storage and error recovery belong to the host. */
export function useTileLayout({
  tiles,
  initialLayout,
  resetLayout = initialLayout,
  onLayoutChange,
}: TileLayoutOptions) {
  const [defaults] = useState(() => snapshot(resetLayout, tiles));
  const [state, render] = useState(() => ({
    layout: snapshot(initialLayout, tiles),
    past: [] as TileLayout[],
    future: [] as TileLayout[],
  }));
  // Commands can be issued in a single event before React renders again.
  const current = useRef(state);
  function commit(next: typeof state) {
    current.current = next;
    render(next);
    onLayoutChange?.(next.layout);
    return true;
  }
  function change(next: TileLayout) {
    const { layout, past } = current.current;
    if (next === layout) return false;
    return commit({
      layout: next,
      past: [...past.slice(-49), layout],
      future: [],
    });
  }
  function edit(action: TileEditAction) {
    return change(applyTileEdit(current.current.layout, action, tiles));
  }
  function undo() {
    const { layout, past, future } = current.current;
    if (!past.length) return false;
    return commit({
      layout: past[past.length - 1],
      past: past.slice(0, -1),
      future: [...future, layout],
    });
  }
  function redo() {
    const { layout, past, future } = current.current;
    if (!future.length) return false;
    return commit({
      layout: future[future.length - 1],
      past: [...past, layout],
      future: future.slice(0, -1),
    });
  }
  function reset() {
    const { layout } = current.current;
    if (
      layout.length === defaults.length &&
      layout.every(
        ({ id, span }, i) =>
          id === defaults[i].id &&
          span.columns === defaults[i].span.columns &&
          span.rows === defaults[i].span.rows,
      )
    )
      return false;
    return change(defaults);
  }
  return {
    layout: state.layout,
    edit,
    undo,
    redo,
    reset,
    canUndo: !!state.past.length,
    canRedo: !!state.future.length,
  };
}
