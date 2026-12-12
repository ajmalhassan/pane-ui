"use client";
import { useId, useState } from "react";
import {
  PageHeader,
  EditableTileBoard,
  Button,
  Checkbox,
  Field,
  useTileLayout,
  Select,
  Text,
  TextArea,
  ViewTransition,
  Theme,
  type TileEditAction,
  type TileLayout,
  type TileSpan,
} from "@pane-ui/react";
import s from "./Dashboard.module.css";

const small: TileSpan = { columns: 1, rows: 1 };
const compact: TileSpan = { columns: 2, rows: 2 };
const wide: TileSpan = { columns: 4, rows: 2 };
const sizes = [compact, small, wide];
function sizeName(span: TileSpan) {
  return span.columns === 4 ? "wide" : span.columns === 2 ? "square" : "small";
}
const tiles = [
  {
    id: "agenda",
    label: "Agenda",
    glyph: "M12 6v6l4 2M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0Z",
    sizes: [wide, compact, small],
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
  const board = useTileLayout({ tiles, initialLayout: initial, storageKey });
  const { layout } = board;
  const [editing, setEditing] = useState(false);
  const [selection, setSelected] = useState<string>();
  const selected = selection ?? layout[0]?.id ?? tiles[0].id;
  const [status, setStatus] = useState("");
  const [completed, setCompleted] = useState<string[]>([]);
  const [read, setRead] = useState<string[]>([]);
  const [note, setNote] = useState(
    "Check the tide before taking the seawall path.",
  );
  const tile = tiles.find(({ id }) => id === selected) ?? tiles[0];
  const selectedIndex = layout.findIndex(({ id }) => id === selected);
  const selectedItem = layout[selectedIndex];
  const detail = selectedItem
    ? tile
    : tiles.find(({ id }) => id === layout[0]?.id);

  // Restoring a saved layout is initial content, not a navigation step.
  const [direction, setDirection] = useState<"forward" | "backward">();

  function arrange(next: boolean) {
    setDirection(next ? "forward" : "backward");
    setEditing(next);
  }

  function edit(action: TileEditAction) {
    if (!board.edit(action)) return;
    setSelected(action.id);
    const label = tiles.find(({ id }) => id === action.id)?.label;
    const message =
      action.type === "reorder"
        ? `${label} moved to position ${action.index + 1}.`
        : action.type === "resize"
          ? `${label} changed to ${sizeName(action.span)}.`
          : `${label} ${action.type === "pin" ? "pinned" : "unpinned"}.`;
    setStatus(message);
  }

  function undo() {
    if (!board.canUndo) return;
    board.undo();
    setStatus("Layout change undone.");
  }

  function save() {
    setStatus(
      board.save()
        ? "Layout saved on this device."
        : "Device storage is unavailable. Your layout is still open here.",
    );
  }

  function reset() {
    setSelected(tiles[0].id);
    setStatus(
      board.reset()
        ? "Default layout restored. Saved layout cleared."
        : "Default layout restored. Device storage could not be cleared.",
    );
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
            onClick={() => arrange(!editing)}
          >
            {editing ? "Done editing" : "Edit layout"}
          </Button>
        }
      />
      <div className={s.workspace}>
        <EditableTileBoard
          tiles={tiles}
          layout={layout}
          editing={editing}
          onEditingChange={arrange}
          selectedId={editing ? selected : detail?.id}
          onSelect={setSelected}
          onActivate={(id) => {
            const origin = layout.findIndex((item) => item.id === detail?.id);
            setDirection(
              layout.findIndex((item) => item.id === id) < origin
                ? "backward"
                : "forward",
            );
            setSelected(id);
          }}
          onEdit={edit}
          labels={{
            resize: (tile, next) => "Make " + tile.label + " " + sizeName(next),
          }}
          face={(item, span) => {
            const { id } = item;
            const tiny = span.columns === 1;
            return {
              "aria-describedby": prefix + id,
              badge:
                id === "tasks" && !tiny
                  ? tasks.length - completed.length
                  : undefined,
              className: s.tile,
              bodyClassName: s.tileBody,
              labelClassName: s.tileLabel,
              "data-wide": span.columns === wide.columns || undefined,
              iconOnly: tiny,
              children: (
                <>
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
                  <span hidden={tiny} id={prefix + id} className={s.metric}>
                    {id === "agenda" && "10:30"}
                    {id === "tasks" && `${completed.length}/${tasks.length}`}
                    {id === "notes" && (note.trim() ? "1 note" : "Empty")}
                    {id === "reading" && `${reading.length - read.length} left`}
                  </span>
                </>
              ),
            };
          }}
          empty={
            <p className={s.empty}>
              No pinned tiles.{" "}
              {editing
                ? "Choose a tile to pin."
                : "Edit the layout to pin a tile."}
            </p>
          }
        />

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
                  Drag a tile or use Alt and the arrow keys to move it. Tap the
                  corner arrow to resize.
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
                      {tile.sizes
                        .filter(
                          (size) => size.columns !== selectedItem.span.columns,
                        )
                        .map((size) => (
                          <Button
                            key={size.columns}
                            onClick={() =>
                              edit({ type: "resize", id: selected, span: size })
                            }
                          >
                            Make {sizeName(size)}
                          </Button>
                        ))}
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
                    <Button aria-disabled={!board.canUndo} onClick={undo}>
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
                  Hold a tile or press F2 to arrange your day.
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
        {status ||
          (board.restore === "restored"
            ? "Saved layout restored."
            : board.restore === "invalid"
              ? "The saved layout could not be restored. Showing the default."
              : "")}
      </p>
    </Theme>
  );
}
