import type { StartSurfaceProps } from "./phoneNavigation.generated.js";
import { PhonePage } from "./PhonePage.js";
import type { PhonePreset } from "./phoneMotion.generated.js";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { View } from "react-native";
import { TileBoard, tileBoardDuration, type TileBoardProps } from "./Board.js";
import {
  DetailTransition,
  TileTitleScope,
  type TitleRef,
  type TitleTransition,
} from "./TitleMotion.js";
import { Transition } from "./Motion.js";
import type { TileLayoutItem } from "./TileEditor.generated.js";

export interface TileHubProps
  extends Pick<
    TileBoardProps,
    "columns" | "gap" | "layout" | "width" | "appear" | "mode" | "version"
  > {
  /** Null selects the board. A detail can also be reached from outside the grid. */
  value: string | null;
  onValueChange: (value: string | null) => void;
  /** Transfer scroll ownership here, after the departing surface exits. */
  onHandoff?: (value: string | null) => void;
  /** Hold the chosen tile until the other tiles have left. */
  selectedLast?: boolean;
  /** Launch with a turning heading, drop a detail title in, or share a caption. */
  titleTransition?: TitleTransition | "phone";
  pagePreset?: PhonePreset;
  header?: ReactNode;
  footer?: ReactNode;
  empty?: ReactNode;
  /** Replace the board with a custom launch surface such as the All Apps list. */
  renderStart?: (presence: StartSurfaceProps) => ReactNode;
  renderTile: (
    item: TileLayoutItem,
    size: { width: number; height: number },
    navigation: { open: () => void; active: boolean },
  ) => ReactNode;
  renderDetail: (
    id: string,
    navigation: { back: () => void; active: boolean },
  ) => ReactNode;
}

const pageDuration = 300;
const overlap = 72;
const hidden = {
  pointerEvents: "none",
  accessibilityElementsHidden: true,
  importantForAccessibility: "no-hide-descendants",
} as const;

/** A controlled, one-level board. Selection belongs to the host. The outgoing
 * surface retains layout while both surfaces animate on the native driver. */
export function TileHub({
  value,
  onValueChange,
  onHandoff,
  mode,
  version,
  renderStart,
  selectedLast = !!renderStart || mode === "start",
  titleTransition = renderStart || mode === "start" ? "phone" : "turnstile",
  pagePreset = version === undefined ? "smooth" : "auto",
  header,
  footer,
  empty,
  renderTile,
  renderDetail,
  layout,
  width,
  appear = false,
  columns,
  gap,
}: TileHubProps) {
  const root = useRef<React.ComponentRef<typeof View>>(null);
  const source: TitleRef = useRef(null);
  const [current, setCurrent] = useState(value);
  const board = current === null;
  const show = value === null;
  const detail = value ?? current;
  const active = board && show;
  const overlay = { position: "absolute" as const, start: 0, end: 0 };
  const phone = titleTransition === "phone";
  const delay = !phone && !board && show ? pageDuration - overlap : 0;
  const [origin, remember] = useState(value);
  const launchTile = selectedLast
    ? board && value !== null
      ? value
      : origin
    : null;
  const hasOrigin =
    launchTile !== null && layout.some((item) => item.id === launchTile);
  const [departure, setDeparture] = useState<number | null>(null);
  const measuring = !phone && mode === "start" && board && layout.length > 0;
  const boardDuration = measuring
    ? departure ?? 0
    : layout.length
      ? tileBoardDuration(layout.length, hasOrigin)
      : pageDuration;

  // Direct detail replacements don't leave the board and need no exit callback.
  useLayoutEffect(() => {
    if (show || !board) setDeparture(null);
    if (selectedLast && board && value !== null) remember(value);
    if (!board && value !== null) setCurrent(value);
  }, [board, value, selectedLast, show]);

  function handoff() {
    setCurrent(value);
    onHandoff?.(value);
  }
  const shared = { show: show && (!phone || board), delay, retainSpace: true };
  return (
    <View ref={root} collapsable={false} style={{ width }}>
      <View
        style={board ? undefined : show ? overlay : { display: "none" }}
        {...(!active && hidden)}
      >
        {header != null && (
          <Transition preset="fade" {...shared}>
            {header}
          </Transition>
        )}
        {/* One presence owner survives pinning or removing the last tile mid-exit. */}
        {renderStart ? (
          renderStart({
            show: shared.show,
            appear,
            retainSpace: true,
            selectedId: launchTile ?? undefined,
            onEntered: () => {},
            onExited: handoff,
          })
        ) : (
          <TileBoard
            empty={empty ?? null}
            {...shared}
            width={width}
            layout={layout}
            columns={columns}
            gap={gap}
            mode={mode}
            version={version}
            onDepartureDuration={setDeparture}
            launchTile={launchTile ?? undefined}
            appear={appear}
            onExited={handoff}
            renderTile={(item, size) => (
              <TileTitleScope
                source={
                  titleTransition === "continuum" && item.id === detail
                    ? source
                    : null
                }
              >
                {renderTile(item, size, {
                  active,
                  open: () => onValueChange(item.id),
                })}
              </TileTitleScope>
            )}
          />
        )}
        {footer != null && (
          <Transition preset="fade" {...shared}>
            {footer}
          </Transition>
        )}
      </View>
      {/* Phone launches wait for the surface callback. Legacy presets overlap the outgoing board. */}
      {phone
        ? !board &&
          detail !== null && (
            <PhonePage
              key={detail}
              show={!show}
              appear
              direction={show ? "backward" : "forward"}
              preset={pagePreset}
              version={version}
              onExited={handoff}
            >
              {renderDetail(detail, {
                back: () => onValueChange(null),
                active: !show,
              })}
            </PhonePage>
          )
        : detail !== null &&
          (!measuring || departure !== null) && (
            <DetailTransition
              key={detail}
              titleTransition={titleTransition}
              width={width}
              root={root}
              source={source}
              style={board && overlay}
              {...(board && hidden)}
              duration={pageDuration}
              // Finish switching the detail from absolute to in-flow layout
              // before the first visible title frame. A shared caption instead
              // needs to overlap the tail of the selected tile's turn.
              delay={
                board
                  ? Math.max(
                      0,
                      boardDuration -
                        (titleTransition === "continuum" ? overlap : 16),
                    )
                  : 0
              }
              show={!show}
              onExited={handoff}
            >
              {renderDetail(detail, {
                back: () => onValueChange(null),
                active: !board && !show,
              })}
            </DetailTransition>
          )}
    </View>
  );
}
