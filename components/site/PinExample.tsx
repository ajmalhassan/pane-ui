"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { applyTileEdit, restoreTileLayout } from "@pane-ui/react";
import {
  observeStart,
  originalStart,
  startKey,
  startTiles,
} from "@/examples/shared/start/startLayout";
import type { ExampleId } from "@/examples/shared/catalog";
import styles from "./site.module.css";

function readStart() {
  const saved = localStorage.getItem(startKey);
  if (saved === null) return originalStart;
  try {
    return restoreTileLayout(JSON.parse(saved), startTiles);
  } catch {
    return null;
  }
}

export function PinExample({
  example,
}: {
  example: Exclude<ExampleId, "start">;
}) {
  const id = "example-" + example;
  const [pinned, setPinned] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    function sync() {
      try {
        setPinned(!!readStart()?.some((tile) => tile.id === id));
        setError("");
      } catch {
        setPinned(false);
      }
    }
    sync();
    return observeStart(sync);
  }, [id]);

  function toggle() {
    try {
      // Another tab may have edited the layout since this page opened.
      const layout = readStart();
      if (!layout) {
        setError("Reset the board to repair the saved layout.");
        return;
      }
      const next = applyTileEdit(
        layout,
        { type: pinned ? "unpin" : "pin", id },
        startTiles,
      );
      if (next !== layout) localStorage.setItem(startKey, JSON.stringify(next));
      setPinned(!pinned);
      setError("");
    } catch {
      setError("Could not save to this device.");
    }
  }
  return (
    <span className={styles.pinExample}>
      <button type="button" onClick={toggle}>
        <svg
          aria-hidden="true"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="currentColor"
        >
          <path
            transform="rotate(45 12 12)"
            d="M6 3h12v2h-2v7l2 2v1h-5v6l-1 2-1-2v-6H6v-1l2-2V5H6Z"
          />
          {pinned && <path d="M1 3h8v2H1z" />}
        </svg>
        {pinned ? "Unpin from board" : "Pin to board"}
      </button>
      {pinned && <Link href="/#board">View board →</Link>}
      {error && <span role="alert">{error}</span>}
    </span>
  );
}
