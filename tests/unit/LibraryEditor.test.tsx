import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import {
  applyTileEdit,
  placeTiles,
  restoreTileLayout,
  type TileEditorTile,
  type TileLayout,
} from "@pane-ui/react";
import { DashboardExample } from "../../examples/shared/DashboardExample";

const one = { columns: 1, rows: 1 };
const long = { columns: 3, rows: 1 };
const catalog: readonly TileEditorTile[] = [
  { id: "tasks", sizes: [one, long] },
  { id: "notes", sizes: [long] },
  { id: "reading", sizes: [one] },
];
const initial: TileLayout = [{ id: "tasks", span: one }];
const storageKey = "pane-ui-dashboard-layout-v1";

beforeEach(() => window.localStorage.clear());

it("places rectangles without filling holes ahead of an earlier tile", () => {
  expect(
    placeTiles(
      [
        { id: "tasks", span: { columns: 2, rows: 2 } },
        { id: "notes", span: long },
        { id: "reading", span: one },
      ],
      4,
    ),
  ).toEqual([
    "tasks tasks . .",
    "tasks tasks . .",
    "notes notes notes reading",
  ]);
  expect(placeTiles([], 4)).toEqual([]);
  expect(() => placeTiles(initial, 0)).toThrow(RangeError);
  expect(() => placeTiles([{ id: "notes", span: long }], 2)).toThrow(
    RangeError,
  );
  expect(() => placeTiles([...initial, ...initial], 4)).toThrow(
    /unique tile ID/,
  );
});

it("applies allowed edits immutably and preserves identity for no-ops", () => {
  const pinned = applyTileEdit(initial, { type: "pin", id: "notes" }, catalog);
  const resized = applyTileEdit(
    pinned,
    { type: "resize", id: "tasks", span: long },
    catalog,
  );
  const reordered = applyTileEdit(
    resized,
    { type: "reorder", id: "tasks", index: 1 },
    catalog,
  );
  expect(reordered).toEqual([
    { id: "notes", span: long },
    { id: "tasks", span: long },
  ]);
  expect(initial).toEqual([{ id: "tasks", span: one }]);
  expect(applyTileEdit(initial, { type: "pin", id: "missing" }, catalog)).toBe(
    initial,
  );
  expect(applyTileEdit(initial, { type: "pin", id: "tasks" }, catalog)).toBe(
    initial,
  );
  expect(
    applyTileEdit(
      initial,
      { type: "reorder", id: "tasks", index: -1 },
      catalog,
    ),
  ).toBe(initial);
  expect(
    applyTileEdit(
      initial,
      { type: "resize", id: "tasks", span: { columns: 2, rows: 1 } },
      catalog,
    ),
  ).toBe(initial);
  expect(
    applyTileEdit(initial, { type: "unpin", id: "tasks" }, catalog),
  ).toEqual([]);
});

it("restores only layouts with unique known IDs and approved spans", () => {
  const parsed = JSON.parse(JSON.stringify(initial));
  expect(restoreTileLayout(parsed, catalog)).toEqual(initial);
  expect(restoreTileLayout(parsed, catalog)).not.toBe(parsed);
  expect(restoreTileLayout([], catalog)).toEqual([]);
  expect(restoreTileLayout(null, catalog)).toBeNull();
  expect(restoreTileLayout([null], catalog)).toBeNull();
  expect(restoreTileLayout([...initial, ...initial], catalog)).toBeNull();
  expect(restoreTileLayout([{ id: "missing", span: one }], catalog)).toBeNull();
  expect(restoreTileLayout([{ id: "notes", span: one }], catalog)).toBeNull();
  expect(
    restoreTileLayout(
      [{ id: "tasks", span: { columns: 1, rows: "1" } }],
      catalog,
    ),
  ).toBeNull();
});

function pinnedLabels() {
  return within(screen.getByRole("group", { name: "Pinned tiles" }))
    .getAllByRole("button")
    .map((button) => button.getAttribute("aria-label"));
}

it("moves tiles by keyboard or drag and undoes a resize", async () => {
  const user = userEvent.setup();
  render(<DashboardExample />);
  await user.click(screen.getByRole("button", { name: "Edit layout" }));
  const move = screen.getByRole("button", { name: "Move later" });
  move.focus();
  await user.keyboard("{Enter}");
  expect(move).toHaveFocus();
  expect(pinnedLabels()).toEqual(["Tasks", "Agenda", "Scratchpad"]);
  expect(screen.getByRole("status")).toHaveTextContent(
    "Agenda moved to position 2.",
  );

  const dataTransfer = { setData: vi.fn() };
  const scratchpad = screen.getByRole("button", { name: "Scratchpad" });
  const target = screen.getByRole("button", { name: "Tasks" });
  fireEvent.dragStart(scratchpad, { dataTransfer });
  fireEvent.dragOver(target, { dataTransfer });
  expect(target).toHaveAttribute("data-drop-target", "true");
  fireEvent.drop(target, { dataTransfer });
  expect(pinnedLabels()).toEqual(["Scratchpad", "Tasks", "Agenda"]);

  await user.click(screen.getByRole("button", { name: "Make wide" }));
  expect(scratchpad).toHaveAttribute("data-wide", "true");
  await user.click(screen.getByRole("button", { name: "Undo" }));
  expect(scratchpad).not.toHaveAttribute("data-wide");
});

it("pins a working tile, saves on request, restores, and clears the saved layout", async () => {
  const user = userEvent.setup();
  const first = render(<DashboardExample />);
  await user.click(screen.getByRole("button", { name: "Edit layout" }));
  await user.selectOptions(
    screen.getByRole("combobox", { name: "Tile" }),
    "reading",
  );
  await user.click(screen.getByRole("button", { name: "Pin tile" }));
  expect(pinnedLabels()).toContain("Reading list");
  expect(localStorage.getItem(storageKey)).toBeNull();
  await user.click(screen.getByRole("button", { name: "Save layout" }));
  first.unmount();

  render(<DashboardExample />);
  expect(screen.getByRole("status")).toHaveTextContent(
    "Saved layout restored.",
  );
  await user.click(screen.getByRole("button", { name: "Reading list" }));
  await user.click(
    screen.getByRole("checkbox", {
      name: "Finished: Field notes from the coast",
    }),
  );
  expect(
    screen.getByRole("button", { name: "Reading list" }),
  ).toHaveTextContent("1 left");
  await user.click(screen.getByRole("button", { name: "Edit layout" }));
  await user.click(screen.getByRole("button", { name: "Unpin tile" }));
  expect(pinnedLabels()).not.toContain("Reading list");
  await user.click(screen.getByRole("button", { name: "Undo" }));
  expect(pinnedLabels()).toContain("Reading list");
  await user.click(screen.getByRole("button", { name: "Reset layout" }));
  expect(pinnedLabels()).toEqual(["Agenda", "Tasks", "Scratchpad"]);
  expect(localStorage.getItem(storageKey)).toBeNull();
});

it("recovers the default layout when saved JSON is malformed", () => {
  localStorage.setItem(storageKey, "invalid");
  render(<DashboardExample />);
  expect(pinnedLabels()).toEqual(["Agenda", "Tasks", "Scratchpad"]);
  expect(screen.getByRole("status")).toHaveTextContent(
    "The saved layout could not be restored.",
  );
});
