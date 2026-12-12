"use client";
import { useId, useEffect, useRef, useState } from "react";
import {
  PageHeader,
  applyTileEdit,
  BoardButton,
  Button,
  Checkbox,
  Field,
  Reflow,
  Select,
  Text,
  TextArea,
  ViewTransition,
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
  {
    id: "agenda",
    label: "Agenda",
    glyph: "M12 6v6l4 2M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0Z",
    sizes: [wide, compact],
  },
  { id: "tasks", label: "Tasks", glyph: "m3 12 6 6L21 6", sizes },
  {
    id: "notes",
    label: "Scratchpad",
    glyph: "M4 3h16v18H4zM8 8h8M8 12h8M8 16h4",
    sizes,
  },
  {
    id: "reading",
    label: "Reading list",
    glyph: "M5 3h14v18l-7-5-7 5z",
    sizes,
  },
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

  // Restoring a saved layout is initial content, not a navigation step.
  const [direction, setDirection] = useState<"forward" | "backward">();

  function selectTile(id: string, index: number) {
    if (!editing) {
      const origin = layout.findIndex((item) => item.id === detail?.id);
      setDirection(index < origin ? "backward" : "forward");
    }
    setSelected(id);
  }

  function change(next: TileLayout) {
    if (next === layout) return;
    setHistory((previous) => [...previous, layout]);
    setLayout(next);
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
    setLayout(previous);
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
    <Theme mode="dark" accent="violet" className={s.dashboard}>
      <PageHeader
        level={2}
        context="Saturday · 16 May"
        heading="daybook"
        className={s.header}
        actions={
          <Button
            variant={editing ? "accent" : "outlined"}
            onClick={() => {
              setDirection(editing ? "backward" : "forward");
              setEditing(!editing);
            }}
          >
            {editing ? "Done editing" : "Edit layout"}
          </Button>
        }
      />
      <div className={s.workspace}>
        <Reflow className={s.stage} duration={editing ? undefined : 0}>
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
                          data-reflow={id}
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
                          onClick={() => selectTile(id, index)}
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
                          <svg
                            className={s.glyph}
                            aria-hidden="true"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.75"
                          >
                            <path d={item.glyph} />
                          </svg>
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
        </Reflow>

        <section
          className={s.panel}
          aria-label={editing ? "Layout controls" : "Tile details"}
        >
          <ViewTransition
            viewKey={editing ? "editor" : detail?.id ?? "empty"}
            direction={direction}
            duration={direction ? undefined : 0}
          >
            {editing ? (
              <>
                <h3>
                  <Text variant="title">Arrange tiles</Text>
                </h3>
                <p>
                  Drag a tile onto another, or use the move buttons to change
                  its position.
                </p>
                <Field className={s.picker} label="Tile">
                  <Select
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
                  </Select>
                </Field>
                <div className={s.actions}>
                  <Button
                    onClick={() =>
                      edit({
                        type: selectedItem ? "unpin" : "pin",
                        id: selected,
                      })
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
                  <p>
                    Save a layout on this device to keep it after reloading.
                  </p>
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
                <h3>
                  <Text variant="title">{detail.label}</Text>
                </h3>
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
                  <Field className={s.picker} label="Trip note">
                    <TextArea
                      value={note}
                      onChange={(event) => setNote(event.target.value)}
                      rows={4}
                      maxLength={300}
                    />
                  </Field>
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
                <h3>
                  <Text variant="title">Tile details</Text>
                </h3>
                <p>Pin a tile to see its details here.</p>
              </>
            )}
          </ViewTransition>
        </section>
      </div>
      <p role="status" className={s.status}>
        {status}
      </p>
    </Theme>
  );
}
