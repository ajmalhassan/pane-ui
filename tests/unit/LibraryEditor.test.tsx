import {
  act,
  fireEvent,
  render,
  screen,
  within,
  renderHook,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import {
  EditableTileBoard,
  useTileLayout,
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
    .filter((button) => button.hasAttribute("aria-pressed"))
    .map((button) => button.getAttribute("aria-label"));
}

it("moves tiles by commands or keyboard and undoes a resize", async () => {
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

  const scratchpad = screen.getByRole("button", { name: "Scratchpad" });
  scratchpad.focus();
  await user.keyboard("{Alt>}{ArrowUp}{ArrowLeft}{/Alt}");
  expect(scratchpad).toHaveFocus();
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

it("uses the same tile for F2, corner resize, Delete and focus recovery", async () => {
  const user = userEvent.setup();
  render(<DashboardExample />);
  const agenda = screen.getByRole("button", { name: "Agenda" });
  agenda.focus();
  await user.keyboard("{F2}");
  expect(screen.getByRole("button", { name: "Done editing" })).toBeVisible();
  for (const size of ["square", "small", "wide"]) {
    await user.click(
      screen.getByRole("button", { name: "Make Agenda " + size }),
    );
    expect(screen.getByRole("button", { name: "Agenda" })).toBe(agenda);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Agenda changed to " + size + ".",
    );
  }
  await user.keyboard("{Escape}");
  expect(agenda).toHaveFocus();
  await user.keyboard("{F2}{Delete}");
  expect(screen.getByRole("button", { name: "Tasks" })).toHaveFocus();
  await user.keyboard("{Delete}{Delete}");
  expect(screen.getByRole("group", { name: "Pinned tiles" })).toHaveFocus();
  expect(screen.getByText(/No pinned tiles/)).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Pin tile" }));
  expect(pinnedLabels()).toEqual(["Scratchpad"]);
});

it("keeps a hold separate from activation and abandons a moving or cancelled press", () => {
  const activate = vi.fn(),
    select = vi.fn(),
    editing = vi.fn();
  const { unmount } = render(
    <EditableTileBoard
      selectedId={undefined}
      layout={initial}
      tiles={[{ ...catalog[0], label: "Tasks" }]}
      editing={false}
      onActivate={activate}
      onSelect={select}
      onEditingChange={editing}
      onEdit={vi.fn()}
    />,
  );
  const tile = screen.getByRole("button", { name: "Tasks" });
  vi.useFakeTimers();
  try {
    const press = () =>
      fireEvent.pointerDown(tile, {
        pointerId: 2,
        isPrimary: true,
        button: 0,
        clientX: 1,
        clientY: 1,
      });
    press();
    fireEvent.pointerMove(tile, { pointerId: 2, clientX: 12, clientY: 1 });
    act(() => vi.advanceTimersByTime(500));
    press();
    fireEvent.pointerCancel(tile, { pointerId: 2 });
    act(() => vi.advanceTimersByTime(500));
    expect(editing).not.toHaveBeenCalled();
    press();
    act(() => vi.advanceTimersByTime(450));
    fireEvent.pointerUp(tile, { pointerId: 2 });
    fireEvent.click(tile, { detail: 1 });
    expect(select).toHaveBeenCalledWith("tasks");
    expect(editing).toHaveBeenCalledWith(true);
    expect(activate).not.toHaveBeenCalled();
    press();
    unmount();
    act(() => vi.advanceTimersByTime(500));
    expect(editing).toHaveBeenCalledTimes(1);
  } finally {
    vi.useRealTimers();
  }
});

it("checks sizes even for unpinned tiles at the narrowest declared width", () => {
  expect(() =>
    render(
      <EditableTileBoard
        selectedId={undefined}
        layout={initial}
        columnsAt={{ narrow: 2 }}
        tiles={catalog.map((tile) => ({ ...tile, label: tile.id }))}
        editing={false}
        onSelect={vi.fn()}
        onEditingChange={vi.fn()}
        onEdit={vi.fn()}
      />,
    ),
  ).toThrow(/smallest board/);
});

it("handles blocked device storage and never records a redundant edit", () => {
  const set = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw Error();
  });
  const remove = vi
    .spyOn(Storage.prototype, "removeItem")
    .mockImplementation(() => {
      throw Error();
    });
  try {
    const { result } = renderHook(() =>
      useTileLayout({ tiles: catalog, initialLayout: initial, storageKey }),
    );
    act(() => {
      expect(result.current.edit({ type: "pin", id: "tasks" })).toBe(false);
    });
    expect(result.current.canUndo).toBe(false);
    act(() => {
      result.current.edit({ type: "unpin", id: "tasks" });
    });
    expect(set).not.toHaveBeenCalled();
    expect(result.current.save()).toBe(false);
    expect(result.current.layout).toEqual([]);
    act(() => {
      expect(result.current.reset()).toBe(false);
    });
    expect(result.current.layout).toEqual(initial);
    act(() => result.current.undo());
    expect(result.current.layout).toEqual([]);
  } finally {
    set.mockRestore();
    remove.mockRestore();
  }
});

it("edits and saves one current arrangement even when React batches multiple commands", () => {
  const { result } = renderHook(() =>
    useTileLayout({ tiles: catalog, initialLayout: initial, storageKey }),
  );
  act(() => {
    result.current.edit({ type: "pin", id: "notes" });
    result.current.edit({ type: "reorder", id: "notes", index: 0 });
    expect(result.current.save()).toBe(true);
  });
  expect(JSON.parse(localStorage.getItem(storageKey)!)).toEqual([
    { id: "notes", span: long },
    ...initial,
  ]);
  act(() => {
    result.current.undo();
    result.current.undo();
  });
  expect(result.current.layout).toEqual(initial);
  expect(result.current.canUndo).toBe(false);
});

it("keeps edits on a bad reload and clears undo only for a changed snapshot", () => {
  const { result } = renderHook(() =>
    useTileLayout({ tiles: catalog, initialLayout: initial, storageKey }),
  );
  act(() => {
    result.current.edit({ type: "pin", id: "notes" });
    result.current.save();
    result.current.reload();
  });
  expect(result.current.canUndo).toBe(true);
  const edited = result.current.layout;
  localStorage.setItem(storageKey, "{");
  act(() => result.current.reload());
  expect(result.current.restore).toBe("invalid");
  expect(result.current.layout).toBe(edited);
  expect(result.current.canUndo).toBe(true);
  act(() => {
    result.current.save();
  });
  expect(result.current.restore).toBe("restored");
  localStorage.setItem(storageKey, "[]");
  act(() => result.current.reload());
  expect(result.current.layout).toEqual([]);
  expect(result.current.canUndo).toBe(false);
  act(() => {
    result.current.reset();
  });
  expect(result.current.restore).toBe("default");
  expect(localStorage.getItem(storageKey)).toBeNull();
});
