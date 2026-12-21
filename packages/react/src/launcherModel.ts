import {
  applyTileEdit,
  tileInsertionCells,
  restoreTileLayout,
  type TileLayout,
  type TileEditAction,
} from "./TileEditor.js";

// A small set of 24-unit strokes for hosts that supply their own artwork.
export const startGlyphs = {
  "arrow-right": "M3 12h18m-8-8 8 8-8 8",
  "arrow-left": "M21 12H3m8-8-8 8 8 8",
  "arrow-down-left": "M19 5 5 19V8m0 11h11",
  "arrow-up-right": "M5 19 19 5H8m11 0v11",
  edit: "M4 16 16 4a2.83 2.83 0 0 1 4 4L8 20l-5 1 1-5ZM14 6l4 4",
  undo: "M10 4 3 11l7 7M3 11h11a7 7 0 0 1 7 7v2",
  close: "m5 5 14 14M19 5 5 19",
  search: "M16 10a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Zm-2 5 7 7",
  check: "m3 13 6 6L21 5",
  "push-pin": "M13 3l8 8m-7-7L8 9H4l11 11v-4l5-6m-10.5 4.5L3 21",
  gear: "M10 2h4l.5 3 2 .9L19 4.5 21.5 8 19 10v4l2.5 2-2.5 3.5-2.5-1.4-2 .9-.5 3h-4l-.5-3-2-.9L5 19.5 2.5 16 5 14v-4L2.5 8 5 4.5l2.5 1.4 2-.9Z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
};

/** Keep the keys in fixed positions while filtering. Append other scripts. */
export function alphabetKeys(groups: readonly { key: string }[]) {
  const available = new Set(groups.map((group) => group.key));
  return [...new Set(["#", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ", ...available])].map(
    (key) => ({ key, enabled: available.has(key) }),
  );
}

export interface LauncherApp {
  id: string;
  label: string;
}
export const pinSizes = {
  medium: { columns: 2, rows: 2 },
  small: { columns: 1, rows: 1 },
  wide: { columns: 4, rows: 2 },
} as const;
export type PinSize = keyof typeof pinSizes;
const sizes = Object.values(pinSizes);
export function launcherLayout(ids: readonly string[]): TileLayout {
  return [...new Set(ids)].map((id) => ({ id, span: pinSizes.medium }));
}
export function editPins(
  pins: TileLayout,
  action: TileEditAction,
  apps: readonly LauncherApp[],
) {
  return applyTileEdit(
    pins,
    action,
    apps.map(({ id }) => ({ id, sizes })),
  );
}
// A sleeping profile can disappear from the catalog. Keep its records through
// edits to other pins. Only an authoritative inventory may prune missing IDs.
export function restorePins(
  data: unknown,
  apps: readonly LauncherApp[],
  complete: boolean,
): TileLayout | null {
  if (!Array.isArray(data)) return null;
  const catalog = data.map((item) => ({ id: item?.id, sizes }));
  const saved = restoreTileLayout(data, catalog);
  if (!complete || !saved) return saved;
  const available = new Set(apps.map((a) => a.id));
  return saved.filter((item) => available.has(item.id));
}
function fold(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").trim().toUpperCase();
}
export function indexApps<T extends LauncherApp>(
  apps: readonly T[],
  query = "",
) {
  const term = fold(query);
  const sections = new Map<string, T[]>();
  let exact: string | undefined;
  for (const item of apps) {
    const text = fold(item.label);
    if (!text.includes(term)) continue;
    const first = Array.from(text)[0] ?? "";
    const key = /\p{L}/u.test(first) ? first : "#";
    if (term && text === term) exact = key;
    const items = sections.get(key) ?? [];
    items.push(item);
    sections.set(key, items);
  }
  return [...sections]
    .sort(
      ([a], [b]) =>
        Number(b === exact) - Number(a === exact) || a.localeCompare(b, "en"),
    )
    .map(([key, items]) => ({
      key,
      items: items.sort(
        (a, b) =>
          (exact === key
            ? Number(fold(b.label) === term) - Number(fold(a.label) === term)
            : 0) ||
          a.label.localeCompare(b.label, "en") ||
          a.id.localeCompare(b.id, "en"),
      ),
    }));
}
/** Frame intervals are estimates from consecutive timestamps on the same clock. */
export function measureFrames(timestamps: readonly number[], hz: number) {
  if (!Number.isFinite(hz) || hz <= 0)
    throw new RangeError("Expected a positive refresh rate");
  const intervals = timestamps
    .slice(1)
    .map((t, i) => t - timestamps[i])
    .filter((ms) => ms > 0 && Number.isFinite(ms))
    .sort((a, b) => a - b);
  const frames = intervals.length;
  return {
    frames,
    missed: intervals.reduce(
      (n, ms) => n + Math.max(0, Math.round((ms * hz) / 1000) - 1),
      0,
    ),
    p95: intervals[Math.ceil(frames * 0.95) - 1] ?? 0,
    worst: intervals[frames - 1] ?? 0,
  };
}

/** Durations in ms. Positions and slop are in logical grid pitches. */
export const tileMotion = {
  hold: 550,
  pickup: 170,
  reflow: 205,
  settle: 150,
  idleScale: 0.84,
  neighborOpacity: 0.65,
  hysteresis: 0.12,
  easing: [0.15, 0.75, 0.25, 1] as const,
} as const;

/** Signed scrolling distance for this frame, in CSS px or native layout units. */
export function edgeScroll(y: number, height: number, elapsed: number) {
  if (height <= 0) return 0;
  const zone = Math.min(64, height * 0.16);
  const amount = Math.max(0, Math.min(1, 1 - Math.min(y, height - y) / zone));
  return (
    (y < height / 2 ? -1 : 1) *
    amount *
    amount *
    Math.min(32, Math.max(0, elapsed)) *
    0.52
  );
}

/** A drag owns an immutable pickup layout. Measure deltas from pickup, including scroll.
 * A preview never becomes the hit-test reference, even when the board wraps.
 */
export function beginTileMove(layout: TileLayout, id: string, columns: number) {
  const source = layout.findIndex((t) => t.id === id);
  if (source < 0) return null;
  const slots = tileInsertionCells(layout, id, columns);
  const origin = slots[source];
  let index = source;
  let preview = layout;
  return {
    id,
    origin,
    moved: false,
    get preview() {
      return preview;
    },
    move(dx: number, dy: number) {
      const distance = (i: number) =>
        Math.hypot(
          slots[i].column - origin.column - dx,
          slots[i].row - origin.row - dy,
        );
      let best = index;
      for (let i = 0; i < slots.length; i++) {
        // Equal cells are common before a wide tile. Prefer the full preceding
        // row, except when returning to the original slot.
        const same =
          slots[i].row === slots[best].row &&
          slots[i].column === slots[best].column;
        if (
          distance(i) < distance(best) ||
          (same && best !== source && (i === source || i > best))
        )
          best = i;
      }
      if (distance(best) + tileMotion.hysteresis >= distance(index))
        return false;
      index = best;
      preview = applyTileEdit(layout, { type: "reorder", id, index }, []);
      return true;
    },
    merge(pins: TileLayout) {
      if (index === source) return pins;
      // Suspended profile entries keep their original slots. Ignore stale drops.
      const ids = new Set(layout.map((t) => t.id));
      let cursor = 0;
      const merged = [...pins];
      for (let i = 0; i < pins.length; i++) {
        if (!ids.has(pins[i].id)) continue;
        if (pins[i].id !== layout[cursor]?.id) return pins;
        merged[i] = preview[cursor++];
      }
      return cursor === layout.length ? merged : pins;
    },
  };
}

/** Track one pointer in viewport coordinates. Scroll is part of the drag delta. */
export function trackTileDrag(
  x: number,
  y: number,
  pitch: number,
  rtl: boolean,
  viewport: { top: number; height: number; scroll: number; max: number },
  scrollTo: (offset: number) => void,
  draw: (dx: number, dy: number) => void,
  shift: (columns: number, rows: number) => void,
) {
  const start = viewport.scroll;
  let frame = 0,
    last = 0,
    dx = 0,
    pointer = y;
  function paint() {
    const dy = pointer - y + viewport.scroll - start;
    draw(dx, dy);
    shift((rtl ? -dx : dx) / pitch, dy / pitch);
  }
  function delta(ms: number) {
    return edgeScroll(pointer - viewport.top, viewport.height, ms);
  }
  function tick(now: number) {
    // A repeated display timestamp is not the end of the scroll range.
    if (last && now <= last) {
      frame = requestAnimationFrame(tick);
      return;
    }
    frame = 0;
    const next = Math.max(
      0,
      Math.min(viewport.max, viewport.scroll + delta(last ? now - last : 16)),
    );
    last = now;
    if (next === viewport.scroll) return;
    viewport.scroll = next;
    scrollTo(next);
    paint();
    frame = requestAnimationFrame(tick);
  }
  return {
    move(pageX: number, pageY: number) {
      dx = pageX - x;
      pointer = pageY;
      paint();
      if (!frame && delta(16)) {
        last = 0;
        frame = requestAnimationFrame(tick);
      }
    },
    stop() {
      if (frame) cancelAnimationFrame(frame);
    },
  };
}

export type StartFolder = { name: string; ids: string[] };
export interface StartOptions {
  columns: 4 | 6;
  hideLabels: boolean;
  pauseLive: boolean;
  locked: boolean;
  wallpaper: boolean;
  hidden: string[];
  labels: Record<string, string>;
  folders: StartFolder[];
}

/** Keep unknown app IDs until their removal has been confirmed by the host. */
export function readStartOptions(data?: unknown): StartOptions {
  const source =
    data && typeof data === "object" ? (data as Partial<StartOptions>) : {};
  const folders: StartFolder[] = [];
  const used = new Set<string>();
  if (Array.isArray(source.folders)) {
    for (const item of source.folders) {
      if (!item || typeof item.name !== "string" || !Array.isArray(item.ids))
        continue;
      const name = item.name.trim().slice(0, 48);
      const ids = [
        ...new Set<string>(
          item.ids.filter(
            (id: unknown) =>
              typeof id === "string" &&
              id.length > 0 &&
              !/\s/.test(id) &&
              !used.has(id),
          ),
        ),
      ];
      if (!name || ids.length < 2) continue;
      ids.forEach((id) => used.add(id));
      folders.push({ name, ids });
    }
  }
  const labels: Record<string, string> = Object.create(null);
  if (
    source.labels &&
    typeof source.labels === "object" &&
    !Array.isArray(source.labels)
  ) {
    for (const [id, text] of Object.entries(source.labels)) {
      if (typeof text === "string" && text.trim())
        labels[id] = text.trim().slice(0, 48);
    }
  }
  const hidden = Array.isArray(source.hidden)
    ? [...new Set(source.hidden.filter((id) => typeof id === "string"))]
    : [];
  return {
    labels,
    hidden,
    wallpaper: source.wallpaper === true,
    columns: source.columns === 6 ? 6 : 4,
    hideLabels: source.hideLabels === true,
    pauseLive: source.pauseLive === true,
    locked: source.locked === true,
    folders,
  };
}

export function groupPins(pins: TileLayout, folders: StartFolder[]) {
  const ids = new Set(pins.map((tile) => tile.id));
  const hidden = new Set(
    folders.flatMap((folder) =>
      folder.ids.filter((id) => ids.has(id)).slice(1),
    ),
  );
  return pins.filter((tile) => !hidden.has(tile.id));
}

export function pruneFolders(options: StartOptions, pins: TileLayout) {
  const ids = new Set(pins.map((tile) => tile.id));
  return {
    ...options,
    folders: options.folders
      .map((folder) => ({
        ...folder,
        ids: folder.ids.filter((id) => ids.has(id)),
      }))
      .filter((folder) => folder.ids.length > 1),
  };
}

/** Seed only from launchable activities provided by the host. */
export function devicePins(apps: readonly LauncherApp[], settings: string) {
  const priority = [
    "phone",
    "contacts",
    "messages",
    "camera",
    "calendar",
    "photos",
    "gallery",
    "clock",
    "maps",
    "chrome",
  ];
  function rank(app: LauncherApp) {
    const index = priority.indexOf(app.label.toLowerCase());
    return index < 0 ? priority.length : index;
  }
  const sorted = [...apps].sort(
    (a, b) => rank(a) - rank(b) || a.label.localeCompare(b.label),
  );
  const targets = launcherLayout(
    sorted.map((app) => app.id).filter((id) => id !== settings),
  );
  const home = { id: settings, span: pinSizes.medium };
  if (targets.length < 7) return [...targets, home];
  // Keep the time and date legible. Four quick launches share one medium slot.
  const clock = sorted.find((app) => app.label.toLowerCase() === "clock");
  const calendar = sorted.find((app) => app.label.toLowerCase() === "calendar");
  const rest = targets.filter(
    (t) => t.id !== clock?.id && t.id !== calendar?.id,
  );
  if (rest.length < 7) return [...targets, home];
  const layout: TileLayout[number][] = rest
    .slice(0, 7)
    .map((tile, i) => (i < 3 ? tile : { ...tile, span: pinSizes.small }));
  if (clock) layout.push({ id: clock.id, span: pinSizes.medium });
  layout.push(home);
  if (calendar) layout.push({ id: calendar.id, span: pinSizes.wide });
  return layout;
}

export function restoreStartSnapshot(
  data: unknown,
  apps: readonly LauncherApp[],
  complete: boolean,
) {
  if (!data || typeof data !== "object" || !("pins" in data)) return null;
  const pins = restorePins(data.pins, apps, complete);
  if (!pins) return null;
  const options = pruneFolders(
    readStartOptions("options" in data ? data.options : undefined),
    pins,
  );
  return { pins, options };
}

export interface AppShortcut {
  id: string;
  label: string;
}
export function launcherCatalog<T extends LauncherApp>(
  apps: readonly T[],
  options: StartOptions,
  protectedId?: string,
) {
  const hidden = new Set(options.hidden);
  const shown: T[] = [],
    concealed: T[] = [];
  for (const app of apps) {
    const label = Object.prototype.hasOwnProperty.call(options.labels, app.id)
      ? options.labels[app.id]
      : null;
    (app.id !== protectedId && hidden.has(app.id) ? concealed : shown).push(
      label ? { ...app, label } : app,
    );
  }
  return { shown, concealed };
}
