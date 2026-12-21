"use client";
import { forwardRef, useEffect, type ReactNode } from "react";
import { BackButton } from "./Button.js";
import {
  BoardButton,
  TileBoard,
  type BoardButtonProps,
  type TileBoardGroup,
  type TileBoardProps,
} from "./TileBoard.js";
import { PageHeader, Stack, type PageHeaderProps } from "./Typography.js";
import { Transition } from "./Transition.js";
import { useTileNavigation } from "./useTileNavigation.js";

/** Destinations open a screen. Commands act in place without changing focus. */
export type TileHubItem = Omit<BoardButtonProps, "onClick" | "id" | "type"> & {
  id: string;
} & (
    | { detail: ReactNode; detailActions?: ReactNode; onClick?: never }
    | {
        onClick: NonNullable<BoardButtonProps["onClick"]>;
        detail?: never;
        detailActions?: never;
      }
  );
export interface TileHubGroup extends Omit<TileBoardGroup, "items"> {
  items: readonly TileHubItem[];
}
export interface TileHubProps
  extends Pick<
      PageHeaderProps,
      "heading" | "level" | "context" | "actions" | "size"
    >,
    Pick<
      TileBoardProps,
      "stackAt" | "navigation" | "wrap" | "captions" | "mode" | "viewportRef"
    > {
  groups: readonly TileHubGroup[];
  /** Destination ID, or null for the board. Keep destination IDs stable during exit. */
  value: string | null;
  onValueChange: (value: string | null) => void;
  /** Accessible name for the detail screen's Back button. */
  backLabel?: string;
}

/** A controlled tile launcher and one level of detail with a shared return path.
 * Import tiles.css alongside styles.css. The host owns history and data. */
export const TileHub = forwardRef<HTMLDivElement, TileHubProps>(
  function TileHub(
    {
      groups,
      heading,
      level,
      size = "hero",
      context,
      actions,
      value,
      onValueChange,
      backLabel,
      ...board
    },
    ref,
  ) {
    const destinations = groups
      .flatMap((group) => group.items)
      .filter((item) => !item.onClick);
    const target = destinations.some((item) => item.id === value)
      ? value
      : null;
    const {
      navigate,
      current,
      boardVisible,
      triggerRef,
      headingRef,
      boardProps,
      transitionProps,
    } = useTileNavigation({ initial: target, appear: true, revealFocus: true });
    useEffect(() => navigate(target), [navigate, target]);
    const active = destinations.find((item) => item.id === current);
    const screen = active && (
      <Stack gap="loose">
        <PageHeader
          level={level}
          headingRef={headingRef}
          heading={active.label}
          back={
            <BackButton label={backLabel} onClick={() => onValueChange(null)} />
          }
          actions={active.detailActions}
        />
        {active.detail}
      </Stack>
    );
    return (
      <Stack ref={ref} inset width="app" gap="loose">
        {boardVisible ? (
          <>
            <Transition
              retainSpace
              show={boardProps.show}
              appear
              direction={boardProps.direction}
              duration={boardProps.duration ?? 220}
            >
              <PageHeader {...{ heading, level, size, context, actions }} />
            </Transition>
            <TileBoard
              linearize
              joined
              {...board}
              {...boardProps}
              selectedId={target ?? undefined}
              groups={groups.map((group) => ({
                ...group,
                items: group.items.map(
                  ({
                    id,
                    detail: _detail,
                    detailActions: _actions,
                    onClick,
                    ...face
                  }) => ({
                    id,
                    content: (
                      <BoardButton
                        {...face}
                        type="button"
                        ref={triggerRef(id)}
                        onClick={onClick ?? (() => onValueChange(id))}
                      />
                    ),
                  }),
                ),
              }))}
            />
          </>
        ) : (
          <Transition key={current} {...transitionProps}>
            {screen}
          </Transition>
        )}
      </Stack>
    );
  },
);
