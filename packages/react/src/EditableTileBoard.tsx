"use client";
import { phoneTileStyle } from "./phoneTileStyle.js";

import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type Ref,
  type HTMLAttributes,
} from "react";
import {
  BoardButton,
  boardFace,
  type TileBoardProps,
  type BoardLinkProps,
  TileBoard,
  type BoardButtonProps,
  type TileBoardBreakpoint,
} from "./TileBoard.js";
import {
  applyTileEdit,
  placeTiles,
  type TileEditAction,
  type TileEditorTile,
  type TileLayout,
  type TileLayoutItem,
  type TileSpan,
} from "./TileEditor.js";
import { tileMotion } from "./launcherModel.js";
import { Reflow } from "./Reflow.js";
import { Transition } from "./Transition.js";
import { useTileDrag } from "./useTileDrag.js";

export interface EditableTile extends TileEditorTile {
  label: string;
}
export type EditableTileFace = Pick<
  BoardButtonProps,
  | "title"
  | "className"
  | "style"
  | "badge"
  | "context"
  | "artwork"
  | "children"
  | "iconOnly"
  | "bodyClassName"
  | "labelClassName"
  | "treatment"
  | "updateKey"
  | "aria-describedby"
  | "aria-label"
>;
export interface EditableTileBoardProps<T extends EditableTile = EditableTile> {
  tiles: readonly T[];
  layout: TileLayout;
  /** Number of small cells across. Every allowed size must fit. @default 4 */
  columns?: number;
  columnsAt?: Partial<Record<TileBoardBreakpoint, number>>;
  /** Split by reading-order position. The first section starts at zero. */
  sections?: readonly {
    start: number;
    label?: string;
    labelId?: string;
    fullWidth?: boolean;
  }[];
  /** Use the tile gutter between adjacent sections. */
  joined?: boolean;
  /** Pass the boardProps returned by useTileNavigation. */
  sequence?: Pick<
    TileBoardProps,
    | "show"
    | "appear"
    | "duration"
    | "speed"
    | "retainSpace"
    | "direction"
    | "onExited"
    | "onEntered"
    | "mode"
    | "viewportRef"
    | "selectedId"
  >;
  /** Keep native links at rest and convert them into selection controls while editing. */
  link?: (tile: T) =>
    | (Pick<BoardLinkProps, "href" | "onClick"> & {
        ref?: Ref<HTMLAnchorElement>;
      })
    | undefined;
  editing: boolean;
  onEditingChange: (editing: boolean) => void;
  /** The selected tile. Pass undefined when there is no selection. */
  selectedId: string | undefined;
  /** Selection in edit mode never activates a destination. */
  onSelect: (id: string) => void;
  onActivate?: (id: string) => void;
  onEdit: (action: TileEditAction) => void;
  /** Return the visual props for a BoardButton. The editor owns interactions. */
  face?: (tile: T, span: TileSpan) => EditableTileFace;
  empty?: ReactNode;
  className?: string;
  "aria-label"?: string;
  /** Override the accessible corner command names and keyboard instructions. */
  labels?: {
    unpin?: (tile: T) => string;
    resize?: (tile: T, next: TileSpan) => string;
    instructions?: string;
  };
}

function nextSize(tile: TileEditorTile, { span }: TileLayoutItem) {
  const index = tile.sizes.findIndex(
    (size) => size.columns === span.columns && size.rows === span.rows,
  );
  if (index === -1) throw new RangeError("Unsupported tile size: " + tile.id);
  return tile.sizes[(index + 1) % tile.sizes.length];
}

/** Controlled Start-style editing with press and hold, direct manipulation and keyboard commands. Import tiles.css. */
export function EditableTileBoard<T extends EditableTile>({
  tiles,
  layout,
  columns = 4,
  columnsAt,
  sections = [{ start: 0 }],
  joined,
  sequence,
  link,
  editing,
  onEditingChange,
  selectedId,
  onSelect,
  onActivate,
  onEdit,
  face,
  empty,
  className = "",
  labels,
  "aria-label": name = "Pinned tiles",
}: EditableTileBoardProps<T>) {
  const root = useRef<HTMLDivElement>(null);
  const hint = useId();
  const catalog = new Map(tiles.map((tile) => [tile.id, tile]));
  const widths = Object.entries(columnsAt ?? {}).filter(
    (entry): entry is [string, number] => entry[1] !== undefined,
  );
  if (
    !sections.length ||
    sections.some(
      ({ start }, i) =>
        !Number.isInteger(start) ||
        (i === 0 ? start !== 0 : start <= sections[i - 1].start),
    )
  )
    throw new RangeError("Sections must start at zero and increase.");
  const min = Math.min(columns, ...widths.map(([, width]) => width));
  for (const tile of tiles) {
    if (
      !tile.sizes.length ||
      tile.sizes.some(
        (span) =>
          !Number.isSafeInteger(span.rows) ||
          !Number.isSafeInteger(span.columns) ||
          span.rows < 1 ||
          span.columns < 1 ||
          span.columns > min,
      )
    )
      throw new RangeError(
        "Every editable size must fit the smallest board: " + tile.id,
      );
  }

  if (catalog.size !== tiles.length)
    throw new Error("Editable tile IDs must be unique.");
  function begin(id: string) {
    onSelect(id);
    onEditingChange(true);
  }
  const phone = typeof sequence?.mode === "function";
  const rate = sequence?.speed ?? 1;
  const speed = rate > 0 && Number.isFinite(rate) ? rate : 0;
  const drag = useTileDrag({
    hold: phone ? tileMotion.hold : undefined,
    root,
    layout,
    editing,
    begin,
    select: onSelect,
    onEdit,
  });
  const { preview } = drag;

  // Leave the departing slot in the map until its inverse turn completes.
  // Undo during exit reuses that very node and reverses its Transition.
  const [displayed, setDisplayed] = useState(layout);
  const ids = new Set(layout.map((item) => item.id));
  const leaving =
    editing &&
    displayed.every((item) => catalog.has(item.id)) &&
    displayed.some((item) => !ids.has(item.id));
  const visible = leaving ? displayed : layout;
  useLayoutEffect(() => {
    if (!leaving) setDisplayed(layout);
  }, [leaving, layout]);
  const arranged =
    preview && !leaving
      ? applyTileEdit(layout, { type: "reorder", ...preview }, tiles)
      : visible;
  const focus = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (focus.current === null) return;
    const buttons = root.current!.querySelectorAll<HTMLElement>(
      ".wp-edit-item:not([data-leaving]) .wp-board-tile",
    );
    (
      buttons[Math.min(focus.current, buttons.length - 1)] ?? root.current!
    ).focus({ preventScroll: true });
    focus.current = null;
  }, [layout, editing, selectedId]);

  const previousIds = new Set(displayed.map((item) => item.id));
  const items = visible.map((item) => {
    const { id, span } = item;
    const tile = catalog.get(id);
    if (!tile) throw new Error("Unknown editable tile: " + id);
    const pinned = ids.has(id);
    const selected = selectedId === id;
    const lifted =
      editing && pinned && (preview ? preview.id === id : selected);
    const next = nextSize(tile, item);
    const grow = next.columns * next.rows > span.columns * span.rows;
    const props = face?.(tile, span);
    function unpin() {
      focus.current = layout.findIndex((item) => item.id === id);
      onEdit({ type: "unpin", id });
    }
    const destination = link?.(tile);
    function intercept(event: { detail: number; preventDefault(): void }) {
      if (event.detail && drag.suppressClick.current) {
        drag.suppressClick.current = false;
        event.preventDefault();
        return true;
      }
      if (!editing) return false;
      event.preventDefault();
      onSelect(id);
      return true;
    }
    const control: HTMLAttributes<HTMLElement> & { "data-tile": string } = {
      "data-tile": id,
      "aria-pressed":
        editing || (!destination && selectedId !== undefined)
          ? selected
          : undefined,
      "aria-describedby": [props?.["aria-describedby"], hint]
        .filter(Boolean)
        .join(" "),
      "aria-keyshortcuts": editing
        ? "Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight Delete"
        : "F2",
      onPointerDown: (event) => {
        if (!leaving) drag.start(event, id);
      },
      onDragStart: (event) => event.preventDefault(),
      onContextMenu: (event) => {
        if (
          editing ||
          ("pointerType" in event.nativeEvent &&
            event.nativeEvent.pointerType === "touch")
        )
          event.preventDefault();
      },
      onKeyDown: (e) => {
        if (editing && destination && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onSelect(id);
        } else if (!editing && e.key === "F2") {
          e.preventDefault();
          begin(id);
        } else if (editing && e.key === "Delete") {
          e.preventDefault();
          if (!e.repeat) unpin();
        } else if (
          editing &&
          e.altKey &&
          ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)
        ) {
          e.preventDefault();
          e.stopPropagation();
          const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
          const earlier =
            e.key === "ArrowUp" || e.key === (rtl ? "ArrowRight" : "ArrowLeft");
          const target =
            layout.findIndex((item) => item.id === id) + (earlier ? -1 : 1);
          if (target < 0 || target >= layout.length) return;
          onSelect(id);
          focus.current = target;
          onEdit({ type: "reorder", id, index: target });
        }
      },
    };
    return {
      id,
      content: (
        <div
          className="wp-edit-item"
          data-reflow={id}
          data-reflow-enter="none"
          data-dragging={preview?.id === id || undefined}
          data-lifted={lifted || undefined}
          data-leaving={!pinned || undefined}
        >
          <Transition
            show={pinned}
            appear={editing && !previousIds.has(id)}
            direction={pinned ? "forward" : "backward"}
            duration={speed ? 190 / speed : 0}
            onExited={() => setDisplayed(layout)}
          >
            <div className="wp-edit-face">
              {destination ? (
                <a
                  {...boardFace({ ...props, label: tile.label })}
                  {...control}
                  ref={destination.ref}
                  href={editing ? undefined : destination.href}
                  role={editing ? "button" : undefined}
                  tabIndex={editing ? 0 : undefined}
                  onClick={(event) => {
                    if (!intercept(event)) destination.onClick?.(event);
                  }}
                />
              ) : (
                <BoardButton
                  {...props}
                  label={tile.label}
                  {...control}
                  onClick={(event) => {
                    if (!intercept(event)) (onActivate ?? onSelect)(id);
                  }}
                />
              )}
              {lifted && !preview && (
                <>
                  <button
                    className="wp-edit-command"
                    type="button"
                    aria-label={labels?.unpin?.(tile) ?? "Unpin " + tile.label}
                    onClick={unpin}
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path
                        transform="rotate(45 12 12)"
                        d="M6 3h12v2h-2v7l2 2v1h-5v6l-1 2-1-2v-6H6v-1l2-2V5H6Z"
                      />
                      <path d="M1 3h8v2H1z" />
                    </svg>
                  </button>
                  {tile.sizes.length > 1 && (
                    <button
                      className="wp-edit-command wp-edit-size"
                      type="button"
                      aria-label={
                        labels?.resize?.(tile, next) ??
                        "Resize " +
                          tile.label +
                          " to " +
                          next.columns +
                          " by " +
                          next.rows
                      }
                      onClick={() => onEdit({ type: "resize", id, span: next })}
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.6"
                      >
                        <path
                          transform={grow ? undefined : "rotate(180 12 12)"}
                          d="M5 5l14 14M7 19h12V7"
                        />
                      </svg>
                    </button>
                  )}
                </>
              )}
            </div>
          </Transition>
        </div>
      ),
    };
  });

  // Each full row uses the combined track count until the sections stack.
  const across =
    sections.filter((s) => !s.fullWidth && s.start < arranged.length).length ||
    1;
  const groups = sections.flatMap(({ start, label, labelId, fullWidth }, i) => {
    const section = arranged.slice(start, sections[i + 1]?.start);
    if (!section.length) return [];
    const members = new Set(section.map((item) => item.id));
    // Preserve node order while previewing moves inside one section.
    const membersInOrder = items.filter((item) => members.has(item.id));
    return [
      {
        label,
        labelId,
        fullWidth,
        rows: placeTiles(section, columns * (fullWidth ? across : 1)),
        rowsAt: Object.fromEntries(
          (fullWidth
            ? Object.entries({
                ...columnsAt,
                medium: columnsAt?.medium ?? columnsAt?.wide ?? columns,
              })
            : widths
          ).map(([size, width]) => [
            size,
            placeTiles(
              section,
              width * (fullWidth && size === "wide" ? across : 1),
            ),
          ]),
        ),
        items: membersInOrder,
      },
    ];
  });
  return (
    <Reflow
      ref={root}
      role="group"
      aria-label={name}
      tabIndex={-1}
      className={"wp-editor " + className}
      data-editing={editing || undefined}
      data-phone-tiles={phone ? "" : undefined}
      style={phone ? phoneTileStyle(speed) : undefined}
      duration={
        editing && speed ? (phone ? tileMotion.reflow : 240) / speed : 0
      }
      easing={
        phone ? "cubic-bezier(" + tileMotion.easing.join(",") + ")" : undefined
      }
      settleDuration={phone && speed ? tileMotion.settle / speed : undefined}
      onKeyDown={(e) => {
        if (editing && e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          const control = (e.target as HTMLElement).closest(".wp-edit-item");
          control?.querySelector<HTMLElement>(".wp-board-tile")?.focus();
          onEditingChange(false);
        }
      }}
    >
      <span id={hint} hidden>
        {labels?.instructions ??
          (editing
            ? "Alt and arrow keys move a tile. Delete unpins. Escape finishes editing."
            : "Hold or press F2 to arrange tiles.")}
      </span>
      {groups.length || sequence ? (
        <TileBoard
          {...sequence}
          joined={joined}
          groups={groups.length ? groups : [{ rows: ["."], items: [] }]}
          className={!groups.length ? "wp-editor-empty" : undefined}
        />
      ) : null}
      {!groups.length && empty}
    </Reflow>
  );
}
