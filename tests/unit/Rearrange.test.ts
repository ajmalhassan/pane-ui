import { it, expect, vi } from "vitest";
import {
  beginTileMove,
  launcherLayout,
  pinSizes,
  edgeScroll,
} from "../../packages/react/src/launcher";
const board = launcherLayout(["a", "b", "c", "d"]);
const ids = (list: typeof board) => list.map((t) => t.id);
it("previews by the lifted tile's origin, holds the boundary and commits exactly once", () => {
  const move = beginTileMove(board, "b", 4)!;
  expect(move.preview).toBe(board);
  expect(move.move(-1.01, 0)).toBe(false);
  expect(move.move(-1.3, 0)).toBe(true);
  expect(ids(move.preview)).toEqual(["b", "a", "c", "d"]);
  expect(move.move(-0.98, 0)).toBe(false);
  expect(move.move(0, 2)).toBe(true);
  expect(ids(move.preview)).toEqual(["a", "c", "d", "b"]);
  expect(ids(board)).toEqual(["a", "b", "c", "d"]);
  expect(move.move(0, 0)).toBe(true);
  expect(move.preview).toBe(board);
});
it("uses valid insertions even across a full-width row and keeps hidden profile slots", () => {
  const wide = { id: "w", span: pinSizes.wide };
  const list = [...board.slice(0, 2), wide, ...board.slice(2)];
  const drag = beginTileMove(list, "w", 4)!;
  drag.move(0, -2);
  expect(ids(drag.preview)).toEqual(["w", "a", "b", "c", "d"]);
  const hidden = launcherLayout(["sleep"])[0];
  expect(ids(drag.merge([list[0], hidden, ...list.slice(1)]))).toEqual([
    "w",
    "sleep",
    "a",
    "b",
    "c",
    "d",
  ]);
  drag.move(0, 2);
  expect(ids(drag.preview)).toEqual(["a", "b", "c", "d", "w"]);
  expect(beginTileMove(list, "unknown", 4)).toBeNull();
});
it("scrolls only at the edges and bounds speed after a missed frame", () => {
  expect(edgeScroll(180, 360, 16)).toBe(0);
  expect(edgeScroll(1, 360, 16)).toBeLessThan(0);
  expect(edgeScroll(359, 360, 16)).toBeGreaterThan(0);
  expect(edgeScroll(600, 360, 900)).toBeLessThan(32);
});
import {
  readStartOptions,
  groupPins,
  devicePins,
} from "../../packages/react/src/launcher";
it("restores disjoint folders and promotes the first available member while a profile sleeps", () => {
  const state = readStartOptions({
    columns: 6,
    hideLabels: true,
    folders: [
      { name: " Work ", ids: ["b", "a", "c", "a"] },
      { name: "also", ids: ["a", "d"] },
      null,
    ],
  });
  expect(state.folders).toEqual([{ name: "Work", ids: ["b", "a", "c"] }]);
  expect(groupPins(board, state.folders).map((p) => p.id)).toEqual(["b", "d"]);
  expect(
    groupPins(
      board.filter((p) => p.id !== "b"),
      state.folders,
    ).map((p) => p.id),
  ).toEqual(["a", "d"]);
  expect(readStartOptions({ columns: 99, folders: "x" }).columns).toBe(4);
});
it("uses real device entries for the initial layout with settings always available", () => {
  const list = devicePins(
    [
      { id: "0:app/.A", label: "A" },
      { id: "0:camera/.Main", label: "Camera" },
    ],
    "settings",
  );
  expect(ids(list)).toEqual(["0:camera/.Main", "0:app/.A", "settings"]);
});

it("keeps live device time and date readable beside compact launchers", () => {
  const apps = [
    "Camera",
    "Messages",
    "Contacts",
    "Clock",
    "Calendar",
    "Phone",
    "Maps",
    "Photos",
    "Chrome",
    "Files",
  ].map((label) => ({ id: label, label }));
  const board = devicePins(apps, "settings");
  expect(board.map((t) => [t.id, t.span.columns])).toEqual([
    ["Phone", 2],
    ["Contacts", 2],
    ["Messages", 2],
    ["Camera", 1],
    ["Photos", 1],
    ["Maps", 1],
    ["Chrome", 1],
    ["Clock", 2],
    ["settings", 2],
    ["Calendar", 4],
  ]);
});

import {
  launcherCatalog,
  restoreStartSnapshot,
  trackTileDrag,
} from "../../packages/react/src/launcher";
it("preserves the settings escape hatch and rejects invalid snapshots", () => {
  const options = readStartOptions({
    hidden: ["a", "settings", null],
    labels: { a: " Alice ", b: 42 },
    folders: [{ name: "my apps", ids: ["a", "b"] }],
  });
  const entries = [
    { id: "a", label: "A" },
    { id: "b", label: "B" },
    { id: "settings", label: "gear" },
  ];
  const catalog = launcherCatalog(entries, options, "settings");
  expect(catalog.concealed[0].label).toBe("Alice");
  expect(catalog.shown.map((a) => a.label)).toEqual(["B", "gear"]);
  expect(
    restoreStartSnapshot({ pins: [board[0]], options }, entries, true)?.options
      .folders,
  ).toEqual([]);
  expect(
    restoreStartSnapshot({ pins: [board[0], board[0]] }, entries, true),
  ).toBeNull();
});
it("mirrors only logical hit testing in an RTL layout", () => {
  let pixels: number[] = [];
  let logical: number[] = [];
  const drag = trackTileDrag(
    100,
    140,
    50,
    true,
    { top: 0, height: 400, scroll: 50, max: 150 },
    () => {},
    (...p) => {
      pixels = p;
    },
    (...p) => {
      logical = p;
    },
  );
  drag.move(205, 170);
  drag.stop();
  expect(pixels).toEqual([105, 30]);
  expect(logical).toEqual([-2.1, 0.6]);
});

it("keeps edge scrolling across repeated frame timestamps until release", () => {
  const queue = new Map<number, FrameRequestCallback>();
  let index = 0;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    queue.set(++index, callback);
    return index;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => queue.delete(id));
  const scroll = vi.fn();
  try {
    const drag = trackTileDrag(
      10,
      20,
      50,
      false,
      { top: 0, height: 500, scroll: 0, max: 100 },
      scroll,
      () => {},
      () => {},
    );
    drag.move(10, 494);
    for (const ms of [100, 100, 116]) {
      const callbacks = [...queue.values()];
      queue.clear();
      for (const callback of callbacks) callback(ms);
    }
    expect(scroll).toHaveBeenCalledTimes(2);
    drag.stop();
    expect(queue.size).toBe(0);
  } finally {
    vi.unstubAllGlobals();
  }
});
