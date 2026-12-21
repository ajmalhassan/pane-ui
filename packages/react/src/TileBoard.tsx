"use client";
import {
  forwardRef,
  useRef,
  type CSSProperties,
  type ReactNode,
  type ComponentPropsWithoutRef,
} from "react";
import type { LinkComponent } from "./ButtonLink.js";
import { useSpatialNavigation } from "./useSpatialNavigation.js";
import { TileSequence, type TileSequenceProps } from "./TileSequence.js";

export type TileBoardBreakpoint = "wide" | "medium" | "narrow";

export interface TileBoardGroup {
  /** Each line names one cell per column. Use a dot for an empty cell. */
  rows: readonly string[];
  /** Replace rows at or below a board width (wide 1080px, medium 810px,
   * narrow 540px). The smallest matching map wins. Keep the same IDs. */
  rowsAt?: Partial<Record<TileBoardBreakpoint, readonly string[]>>;
  /** Item order determines keyboard order and the default animation wave. */
  items: readonly { id: string; content: ReactNode }[];
  label?: string;
  /** Span the full board on a separate row below the side-by-side groups. */
  fullWidth?: boolean;
  /** Reference the heading with aria-describedby on your tiles. */
  labelId?: string;
}
export interface TileBoardProps
  extends Omit<
    TileSequenceProps,
    "items" | "show" | "overlay" | "renderItems"
  > {
  /** Independent maps share the same perspective and animation order. */
  groups: readonly TileBoardGroup[];
  show?: boolean;
  /** Let text-heavy boards flow in one column below 16rem of available space. */
  linearize?: boolean;
  /** Join adjacent maps with the same gutter as neighboring tiles. */
  joined?: boolean;
  /** @default auto */
  captions?: "auto" | "always" | "never";
  /** Container widths of 540, 810 (default) or 1080 pixels.
   * @default medium
   */
  stackAt?: TileBoardBreakpoint | "always" | "never";
  /** @default native */
  navigation?: "native" | "spatial";
  wrap?: boolean;
}

// Map opaque React keys to safe, local CSS area names. Validate before
// emitting CSS, since a single invalid rectangle invalidates the whole grid.
function layout(groups: readonly TileBoardGroup[]) {
  if (!groups.length) throw new Error("TileBoard needs at least one group.");
  const ids = new Map<string, string>();
  const items = groups.flatMap((group) =>
    group.items.map(({ id, content }) => {
      if (!id || id === "." || /\s/.test(id) || ids.has(id))
        throw new Error("Expected a unique tile ID without spaces: " + id);
      const area = "tile" + ids.size;
      ids.set(id, area);
      return { id, content, area };
    }),
  );
  let offset = 0;
  const maps = groups.map(({ items, label, labelId }) => {
    const first = offset;
    offset += items.length;
    return {
      label,
      labelId,
      first,
      last: offset,
      keys: new Set(items.map((item) => item.id)),
      style: {} as Record<string, string | number>,
      sizes: [] as TileBoardBreakpoint[],
      width: 0,
    };
  });
  const tracks = maps.filter((_, i) => !groups[i].fullWidth);
  const columns = tracks.length ? tracks : [maps[0]];
  const style: Record<string, string | number> = {
    "--wp-spaces": columns.length - 1,
  };
  const sizes: TileBoardBreakpoint[] = [];
  // Process in CSS cascade order. A group without an override keeps its
  // preceding width when we recompute the shared tracks for its neighbors.
  for (const size of ["base", "wide", "medium", "narrow"] as const) {
    let changed = false;
    groups.forEach((group, index) => {
      const rows = size === "base" ? group.rows : group.rowsAt?.[size];
      if (!rows) return;
      const map = maps[index];
      if (size !== "base") map.sizes.push(size);
      map.width = compileMap(rows, size, index, map.keys, ids, map.style);
      changed = true;
    });
    if (!changed) continue;
    if (size !== "base") sizes.push(size);
    style["--wp-total-" + size] = columns.reduce(
      (sum, group) => sum + group.width,
      0,
    );
    style["--wp-group-tracks-" + size] = columns
      .map(
        ({ width }) =>
          `calc(var(--wp-cell) * ${width} + ${width - 1} * var(--wp-tile-gap))`,
      )
      .join(" ");
  }
  return { items, maps, style, sizes };
}

function compileMap(
  rows: readonly string[],
  size: string,
  index: number,
  keys: Set<string>,
  ids: Map<string, string>,
  style: Record<string, string | number>,
) {
  const where = `TileBoard group ${index + 1} (${size}): `;
  if (!rows.length) throw new Error(where + "Groups need at least one row.");
  const width = rows[0].trim().split(/\s+/).length;

  // The filled cell count equals the bounding box area only for a rectangle.
  const bounds = new Map<
    string,
    {
      left: number;
      right: number;
      top: number;
      bottom: number;
      count: number;
    }
  >();
  const cells = rows.map((row, y) => {
    const words = row.trim().split(/\s+/);
    if (!row.trim() || words.length !== width)
      throw new Error(where + "All rows must have equal width.");
    return words.map((word, x) => {
      if (word === ".") return ".";
      if (!keys.has(word)) throw new Error(where + "Unknown tile: " + word);
      const box = bounds.get(word) ?? {
        left: x,
        right: x,
        top: y,
        bottom: y,
        count: 0,
      };
      box.left = Math.min(x, box.left);
      box.right = Math.max(x, box.right);
      box.bottom = y;
      box.count++;
      bounds.set(word, box);
      return ids.get(word)!;
    });
  });
  for (const key of keys) {
    const box = bounds.get(key);
    if (!box) throw new Error(where + "Missing tile: " + key);
    if (box.count !== (box.right - box.left + 1) * (box.bottom - box.top + 1))
      throw new Error(where + "Tile must form a rectangle: " + key);
  }

  style["--wp-columns-" + size] = width;
  style["--wp-rows-" + size] = rows.length;
  style["--wp-areas-" + size] = cells
    .map((row) => '"' + row.join(" ") + '"')
    .join(" ");
  return width;
}

/** Each map may use its own dimensions. All wrappers still use the sequence as offset parent. */
export const TileBoard = /* @__PURE__ */ forwardRef<
  HTMLDivElement,
  TileBoardProps
>(function TileBoard(
  {
    groups,
    show = true,
    linearize = false,
    joined,
    className = "",
    style,
    captions = "auto",
    stackAt = "medium",
    navigation = "native",
    wrap,
    ...props
  },
  ref,
) {
  const board = layout(groups);
  const container = useRef<HTMLDivElement>(null);
  useSpatialNavigation(container, {
    enabled: navigation === "spatial" && show,
    wrap,
    selector: ".wp-board-tile",
  });

  return (
    <div className="wp-board-container" ref={container}>
      <TileSequence
        {...props}
        ref={ref}
        show={show}
        items={board.items}
        className={`wp-board ${className}`}
        style={{ ...board.style, ...style }}
        data-maps={board.sizes.join(" ") || undefined}
        data-joined={joined || undefined}
        data-groups={groups.length}
        data-captions={captions}
        data-stack={stackAt}
        data-linearize={linearize || undefined}
        renderItems={(tiles) =>
          board.maps.map(({ label, labelId, first, last, style, sizes }, i) => (
            <div
              className="wp-board-group"
              key={i}
              data-full={groups[i].fullWidth || undefined}
              style={style as CSSProperties}
              data-maps={sizes.join(" ") || undefined}
            >
              {label && (
                <h2 id={labelId} className="wp-board-caption">
                  {label}
                </h2>
              )}
              <div className="wp-board-map">{tiles.slice(first, last)}</div>
            </div>
          ))
        }
      />
    </div>
  );
});

interface BoardFace {
  label: string;
  /** A centered glyph with the label kept as the accessible name. */
  iconOnly?: boolean;
  /** Compact visual count. Describe its meaning with aria-describedby or aria-label. */
  badge?: number | string;
  /** Short visible context such as price or time. Include it in the accessible name. */
  context?: ReactNode;
  /** Change to reveal a new body while keeping the destination and focus stable. */
  updateKey?: string | number;
  /** Shade photography behind the label or center a single glyph above it. */
  treatment?: "poster" | "glyph";
  artwork?: ReactNode;
  children?: ReactNode;
  bodyClassName?: string;
  labelClassName?: string;
}
export interface BoardLinkProps
  extends BoardFace,
    ComponentPropsWithoutRef<"a"> {
  href: string;
  /** Optional router component forwarding props to a single anchor. */
  as?: LinkComponent;
}
export interface BoardButtonProps
  extends BoardFace,
    ComponentPropsWithoutRef<"button"> {}

export function boardFace({
  label,
  iconOnly,
  badge,
  context,
  updateKey,
  artwork,
  treatment,
  children,
  bodyClassName = "",
  labelClassName = "",
  className = "",
  ...props
}: BoardFace & { className?: string }) {
  return {
    "aria-label": label,
    ...props,
    className: `wp-board-tile ${className}`,
    "data-treatment": treatment,
    "data-icon-only": iconOnly || undefined,
    children: (
      <>
        {artwork != null && (
          <span className="wp-board-art" aria-hidden="true" inert>
            {artwork}
          </span>
        )}
        {context != null && <span className="wp-board-context">{context}</span>}
        {children != null && (
          <span
            key={updateKey}
            data-update={updateKey != null || undefined}
            className={`wp-board-body ${bodyClassName}`}
          >
            {children}
          </span>
        )}
        {badge != null && (
          <span className="wp-board-badge" aria-hidden="true">
            {badge}
          </span>
        )}
        {!iconOnly && (
          <span className={`wp-board-label ${labelClassName}`}>{label}</span>
        )}
      </>
    ),
  };
}
export const BoardLink = /* @__PURE__ */ forwardRef<
  HTMLAnchorElement,
  BoardLinkProps
>(function BoardLink({ href, as: Link = "a", ...props }, ref) {
  return <Link ref={ref} href={href} {...boardFace(props)} />;
});
export const BoardButton = /* @__PURE__ */ forwardRef<
  HTMLButtonElement,
  BoardButtonProps
>(function BoardButton(props, ref) {
  return <button ref={ref} type="button" {...boardFace(props)} />;
});
