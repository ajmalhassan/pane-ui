"use client";
import { useId, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  applyTileEdit,
  BoardButton,
  Button,
  Checkbox,
  placeTiles,
  restoreTileLayout,
  Theme,
  TileBoard,
  type TileEditAction,
  type TileLayout,
  type TileSpan,
} from "@pane-ui/react";
import s from "./Dashboard.module.css";

const columns = 4;
const compact: TileSpan = { columns: 2, rows: 2 };
const wide: TileSpan = { columns: 4, rows: 2 };
const sizes = [compact, wide];
const tiles = [
  { id: "agenda", label: "Agenda", glyph: "◷", sizes: [wide, compact] },
  { id: "tasks", label: "Tasks", glyph: "✓", sizes },
  { id: "notes", label: "Scratchpad", glyph: "≡", sizes },
  { id: "reading", label: "Reading list", glyph: "↗", sizes },
];
const initial: TileLayout = tiles.slice(0, 3).map(({ id, sizes }) => ({
  id,
  span: sizes[0],
}));
const storageKey = "pane-ui-dashboard-layout-v1";
const tasks = [
  "Send the route to Jun",
  "Charge the camera",
  "Pack a light layer",
];
const reading = [
  "Field notes from the coast",
  "A guide to blue-hour photography",
];

export function DashboardExample() {
  const prefix = useId();
  const [layout, setLayout] = useState(initial);
  const [history, setHistory] = useState<TileLayout[]>([]);
  const [editing, setEditing] = useState(false);
  const [selected, setSelected] = useState(tiles[0].id);
  const [status, setStatus] = useState("");
  const [dropTarget, setDropTarget] = useState<string>();
  const [completed, setCompleted] = useState<string[]>([]);
  const [read, setRead] = useState<string[]>([]);
  const [note, setNote] = useState(
    "Check the tide before taking the seawall path.",
  );
  const dragSource = useRef<string | null>(null);
  const tile = tiles.find(({ id }) => id === selected) ?? tiles[0];
  const selectedIndex = layout.findIndex(({ id }) => id === selected);
  const selectedItem = layout[selectedIndex];
  const detail = selectedItem
    ? tile
    : tiles.find(({ id }) => id === layout[0]?.id);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved === null) return;
      const restored = restoreTileLayout(JSON.parse(saved), tiles);
      if (!restored) {
        setStatus(
          "The saved layout could not be restored. Showing the default.",
        );
        return;
      }
      setLayout(restored);
      setSelected(restored[0]?.id ?? tiles[0].id);
      setStatus("Saved layout restored.");
    } catch {
      setStatus("The saved layout could not be restored. Showing the default.");
    }
  }, []);

  // Remember the actual positions immediately before a user edit. Measurements
  // from a previous render would be stale after resize, scrolling or zoom.
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const before = useRef(new Map<string, DOMRect>());
  const moving = useRef<Animation[]>([]);
  function arrange(next: TileLayout) {
    for (const [id, node] of buttons.current)
      before.current.set(id, node.getBoundingClientRect());
    moving.current.forEach((animation) => animation.cancel());
    moving.current = [];
    setLayout(next);
  }
  useLayoutEffect(() => {
    if (!before.current.size) return;
    if (!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      const positions = Array.from(buttons.current, ([id, node]) => ({
        node,
        from: before.current.get(id),
        to: node.getBoundingClientRect(),
      }));
      for (const { node, from, to } of positions) {
        if (!from || !to.width || !to.height || !node.animate) continue;
        const x = from.x - to.x,
          y = from.y - to.y;
        if (!x && !y && from.width === to.width && from.height === to.height)
          continue;
        moving.current.push(
          node.animate(
            [
              {
                transformOrigin: "top left",
                transform: `translate(${x}px,${y}px) scale(${from.width / to.width},${from.height / to.height})`,
              },
              { transformOrigin: "top left", transform: "none" },
            ],
            { duration: 220, easing: "cubic-bezier(.2,.7,.25,1)" },
          ),
        );
      }
    }
    before.current.clear();
  }, [layout]);

  function change(next: TileLayout) {
    if (next === layout) return;
    setHistory((previous) => [...previous, layout]);
    arrange(next);
  }

  function edit(action: TileEditAction) {
    const next = applyTileEdit(layout, action, tiles);
    if (next === layout) return;
    const label = tiles.find(({ id }) => id === action.id)?.label;
    const message =
      action.type === "reorder"
        ? `${label} moved to position ${action.index + 1}.`
        : action.type === "resize"
          ? `${label} changed to ${action.span.columns === wide.columns ? "wide" : "square"}.`
          : `${label} ${action.type === "pin" ? "pinned" : "unpinned"}.`;
    change(next);
    setStatus(message);
  }

  function undo() {
    const previous = history.at(-1);
    if (!previous) return;
    arrange(previous);
    setHistory((snapshots) => snapshots.slice(0, -1));
    setStatus("Layout change undone.");
  }

  function save() {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(layout));
      setStatus("Layout saved on this device.");
    } catch {
      setStatus(
        "Device storage is unavailable. Your layout is still open here.",
      );
    }
  }

  function reset() {
    change(initial);
    setSelected(tiles[0].id);
    try {
      window.localStorage.removeItem(storageKey);
      setStatus("Default layout restored. Saved layout cleared.");
    } catch {
      setStatus(
        "Default layout restored. Device storage could not be cleared.",
      );
    }
  }

  function toggleItem(item: string, setItems: typeof setCompleted) {
    setItems((items) =>
      items.includes(item)
        ? items.filter((value) => value !== item)
        : [...items, item],
    );
  }

  return (
    <Theme mode="dark" className={s.dashboard}>
      <header className={s.header}>
        <div>
          <p>Saturday · 16 May</p>
          <h2>Daybook</h2>
        </div>
        <Button
          variant={editing ? "accent" : "outlined"}
          onClick={() => setEditing(!editing)}
        >
          {editing ? "Done editing" : "Edit layout"}
        </Button>
      </header>
      <div className={s.workspace}>
        <div className={s.stage}>
          {layout.length ? (
            <TileBoard
              role="group"
              aria-label="Pinned tiles"
              groups={[
                {
                  rows: placeTiles(layout, columns),
                  items: layout.map(({ id, span }, index) => {
                    const item = tiles.find((entry) => entry.id === id)!;
                    const current = editing
                      ? id === selected
                      : id === detail?.id;
                    return {
                      id,
                      content: (
                        <BoardButton
                          ref={(node) => {
                            if (node) buttons.current.set(id, node);
                            else buttons.current.delete(id);
                          }}
                          label={item.label}
                          aria-describedby={prefix + id}
                          badge={
                            id === "tasks"
                              ? tasks.length - completed.length
                              : undefined
                          }
                          className={s.tile}
                          bodyClassName={s.tileBody}
                          labelClassName={s.tileLabel}
                          data-tile={id}
                          data-wide={span.columns === wide.columns || undefined}
                          data-drop-target={dropTarget === id || undefined}
                          aria-pressed={current}
                          draggable={editing}
                          onClick={() => setSelected(id)}
                          onDragStart={(event) => {
                            if (!editing) return;
                            dragSource.current = id;
                            event.dataTransfer.effectAllowed = "move";
                            event.dataTransfer.setData(
                              "text/plain",
                              item.label,
                            );
                          }}
                          onDragOver={(event) => {
                            if (
                              !editing ||
                              !dragSource.current ||
                              dragSource.current === id
                            )
                              return;
                            event.preventDefault();
                            event.dataTransfer.dropEffect = "move";
                            setDropTarget(id);
                          }}
                          onDragLeave={() =>
                            setDropTarget((target) =>
                              target === id ? undefined : target,
                            )
                          }
                          onDrop={(event) => {
                            const source = dragSource.current;
                            if (!editing || !source) return;
                            event.preventDefault();
                            edit({ type: "reorder", id: source, index });
                            setSelected(source);
                            dragSource.current = null;
                            setDropTarget(undefined);
                          }}
                          onDragEnd={() => {
                            dragSource.current = null;
                            setDropTarget(undefined);
                          }}
                        >
                          <span aria-hidden="true" className={s.glyph}>
                            {item.glyph}
                          </span>
                          <span id={prefix + id} className={s.metric}>
                            {id === "agenda" && "10:30"}
                            {id === "tasks" &&
                              `${completed.length}/${tasks.length}`}
                            {id === "notes" &&
                              (note.trim() ? "1 note" : "Empty")}
                            {id === "reading" &&
                              `${reading.length - read.length} left`}
                          </span>
                        </BoardButton>
                      ),
                    };
                  }),
                },
              ]}
            />
          ) : (
            <p className={s.empty}>
              No pinned tiles.{" "}
              {editing
                ? "Choose a tile to pin."
                : "Edit the layout to pin a tile."}
            </p>
          )}
        </div>

        <section
          className={s.panel}
          aria-label={editing ? "Layout controls" : "Tile details"}
        >
          {editing ? (
            <>
              <h3>Arrange tiles</h3>
              <p>
                Drag a tile onto another, or use the move buttons to change its
                position.
              </p>
              <label className={s.picker}>
                Tile
                <select
                  value={selected}
                  onChange={(event) => setSelected(event.target.value)}
                >
                  {tiles.map(({ id, label }) => (
                    <option key={id} value={id}>
                      {label}
                      {layout.some((item) => item.id === id)
                        ? ""
                        : " (unpinned)"}
                    </option>
                  ))}
                </select>
              </label>
              <div className={s.actions}>
                <Button
                  onClick={() =>
                    edit({ type: selectedItem ? "unpin" : "pin", id: selected })
                  }
                >
                  {selectedItem ? "Unpin tile" : "Pin tile"}
                </Button>
                {selectedItem && (
                  <>
                    <Button
                      onClick={() =>
                        edit({
                          type: "resize",
                          id: selected,
                          span:
                            selectedItem.span.columns === wide.columns
                              ? compact
                              : wide,
                        })
                      }
                    >
                      {selectedItem.span.columns === wide.columns
                        ? "Make square"
                        : "Make wide"}
                    </Button>
                    <Button
                      aria-disabled={selectedIndex === 0}
                      onClick={() =>
                        edit({
                          type: "reorder",
                          id: selected,
                          index: selectedIndex - 1,
                        })
                      }
                    >
                      Move earlier
                    </Button>
                    <Button
                      aria-disabled={selectedIndex === layout.length - 1}
                      onClick={() =>
                        edit({
                          type: "reorder",
                          id: selected,
                          index: selectedIndex + 1,
                        })
                      }
                    >
                      Move later
                    </Button>
                  </>
                )}
              </div>
              <div className={s.storage}>
                <p>Save a layout on this device to keep it after reloading.</p>
                <div className={s.actions}>
                  <Button aria-disabled={!history.length} onClick={undo}>
                    Undo
                  </Button>
                  <Button variant="accent" onClick={save}>
                    Save layout
                  </Button>
                  <Button onClick={reset}>Reset layout</Button>
                </div>
              </div>
            </>
          ) : detail ? (
            <>
              <h3>{detail.label}</h3>
              {detail.id === "agenda" && (
                <dl className={s.agenda}>
                  <div>
                    <dt>10:30</dt>
                    <dd>Meet Jun at the ferry terminal</dd>
                  </div>
                  <div>
                    <dt>12:15</dt>
                    <dd>Lunch at the old harbor</dd>
                  </div>
                  <div>
                    <dt>17:45</dt>
                    <dd>Photo walk along the seawall</dd>
                  </div>
                </dl>
              )}
              {detail.id === "tasks" &&
                tasks.map((task) => (
                  <Checkbox
                    key={task}
                    label={task}
                    checked={completed.includes(task)}
                    onChange={() => toggleItem(task, setCompleted)}
                  />
                ))}
              {detail.id === "notes" && (
                <label className={s.picker}>
                  Trip note
                  <textarea
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    rows={4}
                    maxLength={300}
                  />
                </label>
              )}
              {detail.id === "reading" &&
                reading.map((article) => (
                  <Checkbox
                    key={article}
                    label={`Finished: ${article}`}
                    checked={read.includes(article)}
                    onChange={() => toggleItem(article, setRead)}
                  />
                ))}
              <p className={s.hint}>
                Sample day. Content changes last for this session.
              </p>
            </>
          ) : (
            <>
              <h3>Tile details</h3>
              <p>Pin a tile to see its details here.</p>
            </>
          )}
        </section>
      </div>
      <p role="status" className={s.status}>
        {status}
      </p>
    </Theme>
  );
}
