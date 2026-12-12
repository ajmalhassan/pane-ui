"use client";
import {
  forwardRef,
  type ReactNode,
  type ComponentPropsWithoutRef,
} from "react";
import { TileSequence, type TileSequenceProps } from "./TileSequence.js";

export interface TileCollectionProps
  extends Omit<
    TileSequenceProps,
    "items" | "show" | "renderItems" | "overlay"
  > {
  /** DOM order is also the reading, focus and motion order. */
  items: readonly { id: string; content: ReactNode; wide?: boolean }[];
  show?: boolean;
}
/** A flowing collection for filtered data. Use TileBoard for explicit maps. */
export const TileCollection = forwardRef<HTMLDivElement, TileCollectionProps>(
  function TileCollection(
    { items, show = true, className = "", ...props },
    ref,
  ) {
    return (
      <TileSequence
        {...props}
        ref={ref}
        className={"wp-collection " + className}
        show={show}
        items={items.map(({ id, content, wide }) => ({
          id,
          content,
          size: wide ? "wide" : "small",
        }))}
      />
    );
  },
);

export interface ContentTileProps
  extends Omit<ComponentPropsWithoutRef<"article">, "children"> {
  /** A single BoardLink or BoardButton. */
  children: ReactNode;
  /** An independent command. Never nested in the primary control. */
  action?: ReactNode;
}
/** A full-face destination with room for a sibling command at its trailing edge. */
export const ContentTile = forwardRef<HTMLElement, ContentTileProps>(
  function ContentTile({ children, action, className = "", ...props }, ref) {
    return (
      <article {...props} className={"wp-content-tile " + className} ref={ref}>
        {children}
        {action != null && <div className="wp-content-command">{action}</div>}
      </article>
    );
  },
);
