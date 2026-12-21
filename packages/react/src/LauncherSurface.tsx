"use client";
import { LauncherPanels } from "./LauncherPanels.js";
import { useStartDrag } from "./useStartDrag.js";
import { LiveFace } from "./live.js";
import { useEffect, useRef, type PointerEvent } from "react";
import { useLauncher, type LauncherSurfaceProps } from "./useLauncher.js";
export type { LauncherSurfaceProps, LauncherArtState } from "./useLauncher.js";
import { tileMotion, type LauncherApp } from "./launcherModel.js";
import { StartPager } from "./StartPager.js";
import { PhonePage } from "./PhonePage.js";
import { PhoneStart } from "./PhoneStart.js";
import { StartGlyph as Glyph } from "./StartGlyph.js";
export function LauncherSurface<T extends LauncherApp>(
  props: LauncherSurfaceProps<T>,
) {
  const { page, renderArt, pins } = props;
  const model = useLauncher(props);
  const {
    backdrop,
    menu,
    setMenu,
    manage,
    concealed,
    options,
    folder,
    folderFor,
    members,
    composing,
    cycleSize,
    unpin,
    travelling,
    cover,
    showSettings,
    canUndo,
    revert,
    nav,
    term,
    search,
    editing,
    edit,
    selection,
    select,
    jump,
    showLetters,
    notice,
    report,
    pagerDisabled,
    inventory,
    tile,
    visible,
    moving,
    lift,
    shift,
    release,
    groups,
    alphabet,
    start,
    closeEditor,
    change,
    pin: pinApp,
    open: openApp,
    exited,
    motion,
  } = model;
  const root = useRef<HTMLDivElement>(null);
  const begin = useStartDrag(root, {
    visible,
    moving,
    lift,
    shift,
    release,
    nav,
  });
  useEffect(() => {
    if (!props.homeRequest) return;
    root.current?.querySelectorAll<HTMLElement>("[data-pane]").forEach((el) => {
      el.scrollTop = 0;
    });
  }, [props.homeRequest]);
  const letters = useRef<HTMLButtonElement | null>(null);
  function showAlphabet(button: HTMLButtonElement) {
    letters.current = button;
    showLetters(true);
  }
  const folderOpen = !!folder || menu !== null;
  const wasOpen = useRef(false);
  useEffect(() => {
    if (folderOpen)
      root.current
        ?.querySelector<HTMLElement>(".wp-folder input,.wp-folder button")
        ?.focus({ preventScroll: true });
    else if (jump)
      root.current
        ?.querySelector<HTMLElement>(".wp-launch-jump button:enabled")
        ?.focus({ preventScroll: true });
    else if (wasOpen.current && page === "apps" && letters.current) {
      // WebKit can still be releasing focus from the unmounted grid here.
      const trigger = letters.current;
      requestAnimationFrame(() => {
        if (!trigger.closest("[inert]")) trigger.focus({ preventScroll: true });
      });
    }
    wasOpen.current = jump;
  }, [jump, folderOpen, composing, page]);
  const held = useRef<{
    timer: ReturnType<typeof setTimeout>;
    x: number;
    y: number;
  } | null>(null);
  const suppress = useRef(false);
  function cancelHold() {
    if (held.current) clearTimeout(held.current.timer);
    held.current = null;
  }
  useEffect(() => {
    window.addEventListener("blur", cancelHold);
    return () => {
      window.removeEventListener("blur", cancelHold);
      cancelHold();
    };
  }, []);
  function hold(e: PointerEvent, id: string, fromList = false) {
    cancelHold();
    suppress.current = false;
    if (options.locked && !fromList) return;
    if (e.button !== 0 || !e.isPrimary) return;
    held.current = {
      x: e.clientX,
      y: e.clientY,
      timer: setTimeout(() => {
        suppress.current = true;
        if (fromList) pin(id);
        else begin(id, e.pointerId, e.clientX, e.clientY, options.columns);
      }, tileMotion.hold),
    };
  }
  function pin(id: string) {
    pinApp(id);
    requestAnimationFrame(() => {
      const node = Array.from(
        root.current?.querySelectorAll<HTMLElement>("[data-launch-id]") ?? [],
      ).find((el) => el.dataset.launchId === cover(id));
      node?.scrollIntoView({ block: "nearest" });
      node?.focus({ preventScroll: true });
    });
  }
  function open(app: T, mouse: boolean) {
    if (mouse && suppress.current) {
      suppress.current = false;
      return;
    }
    openApp(app);
  }
  const gesture = (id: string, list = false) => ({
    onPointerDown: (e: PointerEvent) => hold(e, id, list),
    onPointerMove: (e: PointerEvent) => {
      const h = held.current;
      if (h && Math.hypot(e.clientX - h.x, e.clientY - h.y) > 9) cancelHold();
    },
    onPointerCancel: cancelHold,
    onPointerUp: cancelHold,
    onPointerLeave: cancelHold,
    onContextMenu: (e: React.MouseEvent) => {
      e.preventDefault();
      if (
        options.locked ||
        moving ||
        (e.nativeEvent as globalThis.PointerEvent).pointerType === "touch"
      )
        return;
      cancelHold();
      if (list) pin(id);
      else {
        edit(true);
        select(id);
      }
    },
  });
  const surface = (
    <PhoneStart
      {...motion}
      show={!start || motion.show}
      onEntered={start ? motion.onEntered : undefined}
      onExited={start ? exited : undefined}
      className="wp-launch-tiles"
      items={visible.map(({ id, span }) => {
        const app = inventory.get(id)!;
        const group = folderFor(id);
        const label = group?.name ?? app.label;
        const handles = editing && selection === id && !travelling;
        const size =
          span.columns === 1 ? "small" : span.columns === 4 ? "wide" : "large";
        const { art, preview, active } = tile(app, span.columns);

        const cell = backdrop.get(id);
        const wallpaper = cell && (
          <span
            aria-hidden="true"
            className="wp-wallpaper"
            style={{
              insetInlineStart: "calc(-1 * " + cell.column + " * var(--pitch))",
              top: "calc(-1 * " + cell.row + " * var(--pitch))",
              height: "calc(" + cell.rows + " * var(--pitch) - 2cqi)",
            }}
          >
            {props.wallpaper}
          </span>
        );
        const front = (
          <>
            {wallpaper}
            {group ? (
              <span className="wp-folder-icon">
                {members(group)
                  .slice(0, 4)
                  .map((child) => (
                    <span key={child.id}>
                      {renderArt(child, "list", {
                        size: "small",
                        active: false,
                      })}
                    </span>
                  ))}
              </span>
            ) : (
              art
            )}
            {!options.hideLabels && size !== "small" && (
              <span
                className="wp-launch-caption"
                style={{ color: group ? undefined : props.captionColor?.(app) }}
              >
                {label}
              </span>
            )}
          </>
        );
        return {
          id,
          size,
          content: (
            <>
              <button
                type="button"
                data-launch-id={id}
                className="wp-launch-tile"
                data-live-tile={preview ? "" : undefined}
                aria-label={(editing ? "Edit " : "Open ") + label}
                aria-pressed={editing ? selection === id : undefined}
                {...gesture(id)}
                onClick={(e) => open(app, e.detail !== 0)}
              >
                {preview ? (
                  <LiveFace
                    {...preview}
                    active={active}
                    front={<span className="wp-launch-face">{front}</span>}
                    back={
                      <span className="wp-launch-face">
                        {wallpaper}
                        {preview.back}
                      </span>
                    }
                  />
                ) : (
                  front
                )}
              </button>
              {handles && (
                <>
                  <button
                    className="wp-corner"
                    aria-label={(group ? "Ungroup " : "Unpin ") + label}
                    type="button"
                    disabled={!!moving}
                    onClick={unpin}
                  >
                    <Glyph name="push-pin" size={18} />
                  </button>
                  <button
                    className="wp-corner wp-resize"
                    aria-label={"Resize " + label}
                    type="button"
                    disabled={!!moving}
                    onClick={cycleSize}
                  >
                    <Glyph
                      name={
                        size === "small" ? "arrow-up-right" : "arrow-down-left"
                      }
                      size={18}
                    />
                  </button>
                </>
              )}
            </>
          ),
        };
      })}
    />
  );
  return (
    <div
      className="wp-launch"
      ref={root}
      data-moving={moving || undefined}
      data-columns={options.columns}
      style={
        {
          "--wp-pickup":
            (nav.speed ?? 1) > 0
              ? tileMotion.pickup / (nav.speed ?? 1) + "ms"
              : "0ms",
          "--wp-idle-scale": tileMotion.idleScale,
          "--wp-dim": tileMotion.neighborOpacity,
        } as React.CSSProperties
      }
    >
      <div inert={jump || folderOpen} style={{ height: "100%" }}>
        <StartPager
          value={page}
          onValueChange={change}
          disabled={pagerDisabled}
          start={
            <div
              className="wp-launch-start"
              onClick={(e) => {
                if (editing && !moving && e.target === e.currentTarget)
                  closeEditor();
              }}
            >
              {surface}
              {motion.show && (
                <div className="wp-launch-tools">
                  {props.settingsId && (
                    <button
                      type="button"
                      aria-label="Launcher settings"
                      onClick={showSettings}
                    >
                      <Glyph name="gear" size={22} />
                    </button>
                  )}
                  {canUndo && !editing && (
                    <button type="button" aria-label="Undo" onClick={revert}>
                      <Glyph name="undo" size={21} />
                    </button>
                  )}
                  {!options.locked && visible.length > 0 && !selection && (
                    <button
                      type="button"
                      aria-label={editing ? "done" : "Edit tiles"}
                      onClick={() => (editing ? closeEditor() : edit(true))}
                    >
                      <Glyph name={editing ? "check" : "edit"} size={22} />
                    </button>
                  )}
                  <button
                    type="button"
                    className="wp-launch-next"
                    aria-label="All apps"
                    onClick={() => change("apps")}
                  >
                    <Glyph name="arrow-right" size={36} />
                  </button>
                </div>
              )}
            </div>
          }
          apps={
            <PhonePage
              {...motion}
              show={start || motion.show}
              direction={motion.show ? "backward" : "forward"}
              preset="apps"
              speed={nav.speed}
              version={nav.version}
              onEntered={!start ? motion.onEntered : undefined}
              onExited={!start ? exited : undefined}
            >
              <div className="wp-launch-list">
                <div data-phone-part="heading" className="wp-launch-tools">
                  <button
                    type="button"
                    onClick={() => change("start")}
                    aria-label="Back to tiles"
                  >
                    <Glyph name="arrow-left" size={30} />
                  </button>
                  <div className="wp-launch-search">
                    <Glyph name="search" size={19} />
                    <input
                      type="search"
                      placeholder="search"
                      aria-label="Search apps"
                      value={term}
                      onKeyDown={(e) => {
                        const first = groups[0]?.items[0];
                        if (
                          e.key === "Enter" &&
                          term.trim() &&
                          first &&
                          !e.nativeEvent.isComposing
                        )
                          openApp(first);
                      }}
                      onChange={(e) => {
                        search(e.target.value);
                        const pane = e.currentTarget.closest("[data-pane]");
                        if (pane) pane.scrollTop = 0;
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    aria-label="Jump to a letter"
                    onClick={(e) => showAlphabet(e.currentTarget)}
                  >
                    a–z
                  </button>
                </div>
                {concealed.length > 0 && !options.locked && (
                  <button type="button" onClick={() => setMenu("")}>
                    Hidden apps
                  </button>
                )}
                {!groups.length && <p>No apps found</p>}
                {groups.map((group) => (
                  <div key={group.key}>
                    <button
                      type="button"
                      data-letter-key={group.key}
                      data-phone-part="heading"
                      className="wp-launch-letter"
                      aria-label={"Jump to a letter from " + group.key}
                      onClick={(e) => showAlphabet(e.currentTarget)}
                    >
                      {group.key.toLowerCase()}
                    </button>
                    {group.items.map((app) => {
                      const pinned = pins.some((p) => p.id === app.id);
                      return (
                        <div
                          className="wp-launch-row"
                          key={app.id}
                          data-phone-part="row"
                          data-phone-id={app.id}
                        >
                          <button
                            type="button"
                            {...gesture(app.id, true)}
                            onClick={(e) => open(app, e.detail !== 0)}
                            aria-label={"Open " + app.label}
                          >
                            <i>
                              {renderArt(app, "list", {
                                active: false,
                                size: "small",
                              })}
                            </i>
                            <span>{app.label}</span>
                          </button>
                          {((props.onOptionsChange && !options.locked) ||
                            (props.appDetails && props.external?.(app))) && (
                            <button
                              type="button"
                              aria-label={"App actions " + app.label}
                              onClick={() => manage(app)}
                            >
                              <span
                                aria-hidden="true"
                                className="wp-launch-more"
                              >
                                •••
                              </span>
                            </button>
                          )}
                          {(!options.locked || pinned) &&
                            (!props.onOptionsChange ||
                              options.locked ||
                              term.trim() !== "") && (
                              <button
                                type="button"
                                aria-label={
                                  (pinned ? "Find " : "Pin ") + app.label
                                }
                                onClick={() => pin(app.id)}
                              >
                                <Glyph
                                  name={pinned ? "check" : "push-pin"}
                                  size={19}
                                />
                              </button>
                            )}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </PhonePage>
          }
        />
      </div>
      <LauncherPanels model={model} props={props} pin={pin} />
      {jump && (
        <div
          className="wp-launch-jump"
          role="group"
          aria-label="Alphabet"
          onClick={(event) => {
            if (event.target === event.currentTarget) showLetters(false);
          }}
        >
          <div>
            {alphabet.map(({ key, enabled }) => (
              <button
                type="button"
                key={key}
                disabled={!enabled}
                aria-label={"Jump to " + key}
                onClick={() => {
                  letters.current = null;
                  showLetters(false);
                  const target = Array.from(
                    root.current?.querySelectorAll<HTMLButtonElement>(
                      "[data-letter-key]",
                    ) ?? [],
                  ).find((el) => el.dataset.letterKey === key);
                  requestAnimationFrame(() => {
                    const pane = target?.closest("[data-pane]");
                    const tools = pane?.querySelector(".wp-launch-tools");
                    if (pane && target && tools)
                      pane.scrollTop +=
                        target.getBoundingClientRect().top -
                        tools.getBoundingClientRect().bottom -
                        8;
                    target?.focus({ preventScroll: true });
                  });
                }}
              >
                {key.toLowerCase()}
              </button>
            ))}
            <button
              type="button"
              aria-label="Close alphabet"
              onClick={() => showLetters(false)}
            >
              <Glyph name="close" size={23} />
            </button>
          </div>
        </div>
      )}
      {notice && (
        <button
          type="button"
          className="wp-launch-editor"
          onClick={() => report("")}
        >
          {notice}
        </button>
      )}
    </div>
  );
}
