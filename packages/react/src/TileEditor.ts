export interface TileSpan {
  readonly columns: number;
  readonly rows: number;
}

export interface TileLayoutItem {
  readonly id: string;
  readonly span: TileSpan;
}

/** Pinned tiles in their desired reading and tab order. */
export type TileLayout = readonly TileLayoutItem[];

export interface TileEditorTile {
  readonly id: string;
  /** The first size is used when pinning. */
  readonly sizes: readonly TileSpan[];
}

export type TileEditAction =
  | { type: "pin"; id: string }
  | { type: "unpin"; id: string }
  | { type: "reorder"; id: string; index: number }
  | { type: "resize"; id: string; span: TileSpan };

function validId(id: unknown): id is string {
  return typeof id === "string" && !!id && id !== "." && !/\s/.test(id);
}

function positiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function validSpan(span: unknown): span is TileSpan {
  return (
    typeof span === "object" &&
    span !== null &&
    "columns" in span &&
    "rows" in span &&
    positiveInteger(span.columns) &&
    positiveInteger(span.rows)
  );
}

function sameSize(first: TileSpan, second: TileSpan) {
  return first.columns === second.columns && first.rows === second.rows;
}

/** Return a clean copy of saved data if the entire layout matches the tile catalog. */
export function restoreTileLayout(
  data: unknown,
  tiles: readonly TileEditorTile[],
): TileLayout | null {
  if (!Array.isArray(data) || data.length > tiles.length) return null;

  const catalog = new Map(tiles.map((tile) => [tile.id, tile.sizes]));
  const seen = new Set<string>();
  const layout: TileLayoutItem[] = [];
  for (const entry of data) {
    if (
      typeof entry !== "object" ||
      entry === null ||
      !validId(entry.id) ||
      !validSpan(entry.span) ||
      seen.has(entry.id)
    ) {
      return null;
    }
    const sizes = catalog.get(entry.id);
    const span = sizes?.find((size) => sameSize(size, entry.span));
    if (!span) return null;
    seen.add(entry.id);
    layout.push({
      id: entry.id,
      span: { columns: span.columns, rows: span.rows },
    });
  }
  return layout;
}

/** Apply an edit to a valid layout. Invalid edits and no-ops retain reference identity. */
export function applyTileEdit(
  layout: TileLayout,
  action: TileEditAction,
  tiles: readonly TileEditorTile[],
): TileLayout {
  const index = layout.findIndex((item) => item.id === action.id);
  if (action.type === "pin") {
    const span = tiles.find((tile) => tile.id === action.id)?.sizes[0];
    if (index >= 0 || !validId(action.id) || !validSpan(span)) return layout;
    return [...layout, { id: action.id, span: { ...span } }];
  }
  if (index < 0) return layout;

  switch (action.type) {
    case "unpin":
      return layout.filter((item) => item.id !== action.id);
    case "reorder": {
      const target = action.index;
      if (
        !Number.isInteger(target) ||
        target < 0 ||
        target >= layout.length ||
        index === target
      )
        return layout;
      const reordered = [...layout];
      reordered.splice(index, 1);
      reordered.splice(target, 0, layout[index]);
      return reordered;
    }
    case "resize": {
      const sizes = tiles.find((tile) => tile.id === action.id)?.sizes;
      if (!sizes || !validSpan(action.span)) return layout;
      const span = sizes.find((size) => sameSize(size, action.span));
      if (!span || sameSize(layout[index].span, span)) return layout;
      return layout.map((item) =>
        item.id === action.id ? { id: item.id, span: { ...span } } : item,
      );
    }
  }
}

/** Place tiles in reading order and return the whitespace-delimited rows TileBoard accepts. */
export function placeTiles(layout: TileLayout, columns: number): string[] {
  return pack(layout, columns).rows.map((cells) => cells.join(" "));
}

/** Probe each insertion point while packing the other tiles once. */
export function tileInsertionCells(
  layout: TileLayout,
  id: string,
  columns: number,
) {
  const item = layout.find((t) => t.id === id);
  if (!item) return [];
  return pack(
    layout.filter((t) => t !== item),
    columns,
    item.span,
  ).slots;
}

function pack(layout: TileLayout, columns: number, probe?: TileSpan) {
  if (!positiveInteger(columns)) {
    throw new RangeError("Tile columns must be a positive integer.");
  }

  if (probe && (!validSpan(probe) || probe.columns > columns))
    throw new RangeError("Tile span does not fit the board");
  const slots: { row: number; column: number }[] = [];
  const rows: string[][] = [];
  const seen = new Set<string>();
  let row = 0;
  let column = 0;
  function next(span: TileSpan, row: number, column: number) {
    function fits() {
      if (column + span.columns > columns) return false;
      for (let y = row; y < row + span.rows; y++) {
        for (let x = column; x < column + span.columns; x++) {
          const cell = rows[y]?.[x];
          if (cell && cell !== ".") return false;
        }
      }
      return true;
    }

    while (!fits()) {
      column++;
      if (column === columns) {
        column = 0;
        row++;
      }
    }
    return { row, column };
  }
  for (const { id, span } of layout) {
    if (!validId(id) || seen.has(id)) {
      throw new Error("Expected a unique tile ID without spaces: " + id);
    }
    if (!validSpan(span) || span.columns > columns) {
      throw new RangeError("Tile span does not fit the board: " + id);
    }
    seen.add(id);

    if (probe) slots.push(next(probe, row, column));
    ({ row, column } = next(span, row, column));
    for (let y = row; y < row + span.rows; y++) {
      const cells = (rows[y] ??= Array<string>(columns).fill("."));
      cells.fill(id, column, column + span.columns);
    }
  }
  if (probe) slots.push(next(probe, row, column));
  return { rows, slots };
}

/** Minimum tile dimensions in layout units at the default text size. */
export interface TileMinimum {
  minWidth?: number;
  minHeight?: number;
}

/** Resolve display spans without modifying the user's saved board. */
export function fitTileLayout(
  layout: TileLayout,
  {
    width,
    columns,
    gap = 8,
    fontScale = 1,
    minWidth = 140,
    minHeight = 140,
  }: TileMinimum & {
    width: number;
    columns: number;
    gap?: number;
    fontScale?: number;
  },
): TileLayout {
  if (!positiveInteger(columns))
    throw new RangeError("Tile columns must be a positive integer.");
  if (!Number.isFinite(width) || width <= 0) return layout;
  const gutter = Math.max(0, Math.min(gap, width / columns));
  const pitch = (width + gutter) / columns;
  const scale = Number.isFinite(fontScale) ? Math.max(1, fontScale) : 1;
  const cells = (size: number) =>
    Number.isFinite(size) ? Math.ceil((size * scale + gutter) / pitch) : 1;
  const across = Math.max(
    1,
    Math.floor(columns / Math.max(1, cells(minWidth))),
  );
  // Prefer equal tracks to a three-column tile followed by a stranded cell.
  const minimum = Math.floor(columns / across);
  const high = cells(minHeight);
  return layout.map((item) => {
    const cols = Math.min(columns, Math.max(minimum, item.span.columns));
    const rows = Math.max(high, item.span.rows);
    return cols === item.span.columns && rows === item.span.rows
      ? item
      : { ...item, span: { columns: cols, rows } };
  });
}
