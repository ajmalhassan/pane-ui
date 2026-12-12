"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  applyTileEdit,
  restoreTileLayout,
  type TileEditAction,
  type TileEditorTile,
  type TileLayout,
} from "./TileEditor.js";

export interface TileLayoutOptions {
  tiles: readonly TileEditorTile[];
  initialLayout: TileLayout;
  /** Optional device snapshot. Use a new component key when switching users or boards. */
  storageKey?: string;
}

/** Read after hydration or on reload. Only save and reset write to storage. */
export function useTileLayout({
  tiles,
  initialLayout,
  storageKey: key,
}: TileLayoutOptions) {
  const initial = useRef({ tiles, initialLayout, storageKey: key });
  const { storageKey } = initial.current;
  // An event can issue several commands before React flushes a render.
  // Keep the open document and its history together for edit + save or undo.
  const current = useRef({
    layout: initialLayout,
    history: [] as TileLayout[],
  });
  const [{ layout, history }, render] = useState(current.current);
  function commit(next: TileLayout, history: TileLayout[]) {
    current.current = { layout: next, history };
    render(current.current);
  }
  const [restore, setRestore] = useState<"default" | "restored" | "invalid">(
    "default",
  );

  // Keep undo history unless the shared board actually changed.
  const reload = useCallback(() => {
    const { tiles, storageKey, initialLayout } = initial.current;
    if (!storageKey) return;
    try {
      const saved = window.localStorage.getItem(storageKey);
      const next =
        saved === null
          ? initialLayout
          : restoreTileLayout(JSON.parse(saved), tiles);
      if (next) {
        if (JSON.stringify(current.current.layout) !== JSON.stringify(next))
          commit(next, []);
        setRestore(saved === null ? "default" : "restored");
        return;
      }
    } catch {
      // A denied storage read is recoverable. Keep the open layout.
    }
    setRestore("invalid");
  }, []);
  useEffect(reload, [reload]);

  function change(next: TileLayout) {
    const { layout, history } = current.current;
    if (next === layout) return false;
    commit(next, [...history.slice(-49), layout]);
    return true;
  }
  function edit(action: TileEditAction) {
    return change(applyTileEdit(current.current.layout, action, tiles));
  }
  function undo() {
    const { history } = current.current;
    if (!history.length) return;
    commit(history[history.length - 1], history.slice(0, -1));
  }
  function save() {
    if (!storageKey) return false;
    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify(current.current.layout),
      );
      setRestore("restored");
      return true;
    } catch {
      return false;
    }
  }
  function reset() {
    change(initial.current.initialLayout);
    if (!storageKey) return true;
    try {
      window.localStorage.removeItem(storageKey);
      setRestore("default");
      return true;
    } catch {
      return false;
    }
  }
  return {
    layout,
    edit,
    canUndo: !!history.length,
    undo,
    save,
    reset,
    reload,
    restore,
  };
}
