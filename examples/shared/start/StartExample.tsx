"use client";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type MouseEvent,
  type ComponentType,
} from "react";
import {
  Theme,
  EditableTileBoard,
  useTileLayout,
  Button,
  AppBar,
  AppBarAction,
  Dialog,
  type TileEditAction,
  TileMotion,
  startWave,
  useTileNavigation,
  Transition,
  BackButton,
} from "@pane-ui/react";
import {
  startTiles,
  originalStart,
  startKey,
  observeStart,
  appNames,
  type StartApp,
  type StartTile,
} from "./startLayout";
import { sizeName, startFace } from "./StartTiles";
import { featured, ExampleArt } from "./ExampleArt";
import { Clock, CommandIcon, Palette, useStartAccent } from "./StartSurface";
import { PhonePage, PhonePart } from "@pane-ui/react/phone";
import { launcherPreset } from "../launcher/model";
import { MotionRates, useMotionSpeed, type MotionSpeed } from "./MotionSpeed";
import { followsHere, useTileLinks } from "./useTileLinks";
import { Mark } from "./Mark";

import { StartAppViews, type PhotoProps } from "./StartAppViews";
import s from "./start.module.css";

function parseApp(): StartApp | null {
  const value = new URL(location.href).searchParams.get("app");
  return value && Object.prototype.hasOwnProperty.call(appNames, value)
    ? (value as StartApp)
    : null;
}
/** The host supplies its routes and optional image renderer. */
export function StartExample({
  site = "",
  home = "/",
  examples = site + "/examples",
  photo,
  exampleHref,
  children,
  motion,
}: {
  motion?: MotionSpeed;
  children?: ReactNode;
  site?: string;
  home?: string;
  examples?: string;
  exampleHref?: (id: string) => string;
  photo?: ComponentType<PhotoProps>;
}) {
  const {
    phase,
    current,
    navigate,
    triggerRef,
    boardVisible,
    headingRef,
    boardProps,
    transitionProps,
  } = useTileNavigation<StartApp>({ revealFocus: true });
  const local = useMotionSpeed();
  const { speed, rate } = motion ?? local;
  const links = useTileLinks();
  const [launchId, setLaunchId] = useState<StartApp | null>(null);
  const board = useTileLayout({
    tiles: startTiles,
    initialLayout: originalStart,
    storageKey: startKey,
  });
  const { reload } = board;
  useEffect(() => observeStart(reload), [reload]);
  const palette = useStartAccent();
  const [editing, setEditing] = useState(false);
  const [picker, setPicker] = useState(false);
  const [selection, select] = useState<string>();
  const selected =
    board.layout.find((tile) => tile.id === selection)?.id ??
    board.layout[0]?.id ??
    "";
  const [message, say] = useState("");
  const editButton = useRef<HTMLButtonElement>(null);
  const pinOpener = useRef<HTMLButtonElement>(null);
  function openPicker(event: MouseEvent<HTMLButtonElement>) {
    pinOpener.current = event.currentTarget;
    setPicker(true);
  }
  const surface = useRef<HTMLDivElement>(null);
  const focusPin = useRef<string | undefined>(undefined);

  const selectedIndex = board.layout.findIndex(
    (entry) => entry.id === selected,
  );
  const pinned = new Set(board.layout.map((tile) => tile.id));
  const available = startTiles.filter((tile) => !pinned.has(tile.id));

  function arrange(next: boolean) {
    setEditing(next);
    say("");
  }

  function edit(action: TileEditAction) {
    if (!board.edit(action)) return;
    const tile = startTiles.find((tile) => tile.id === action.id)!;
    if (action.type === "unpin") {
      const index = board.layout.findIndex((item) => item.id === action.id);
      select((board.layout[index + 1] ?? board.layout[index - 1])?.id);
    } else select(action.id);
    if (action.type === "pin") {
      setEditing(true);
      setPicker(false);
      focusPin.current = action.id;
    }
    const result =
      action.type === "reorder"
        ? "moved to position " + (action.index + 1)
        : action.type === "resize"
          ? "is now " + sizeName(action.span)
          : action.type === "pin"
            ? "pinned"
            : "unpinned";
    say(
      board.save()
        ? tile.label + " " + result + "."
        : "Storage unavailable. Changes last for this visit.",
    );
  }
  function revealPin() {
    if (!focusPin.current || picker) return;
    const id = focusPin.current;
    const node = surface.current?.querySelector<HTMLElement>(
      '[data-tile="' + id + '"]',
    );
    if (!node) return;
    focusPin.current = undefined;
    node.focus({ preventScroll: true });
    node.scrollIntoView({ block: "nearest" });
  }
  const wasDetail = useRef(false);
  useEffect(() => {
    if (phase === "detail") {
      wasDetail.current = true;
      setEditing(false);
      setPicker(false);
    }
    if (phase === "board" && wasDetail.current) {
      wasDetail.current = false;
      if (!surface.current?.contains(document.activeElement))
        editButton.current?.focus();
    }
  }, [phase]);
  // A history traversal can reverse an in-flight turn. Restore the scroll
  // only when the visible surface changes, never mid-animation.
  const boardScroll = useRef<number | null>(null);
  const restoration = useRef<ScrollRestoration | null>(null);
  function holdScroll() {
    if (restoration.current === null)
      restoration.current = history.scrollRestoration;
    history.scrollRestoration = "manual";
    if (!surface.current?.hidden) boardScroll.current = window.scrollY;
  }
  function releaseScroll() {
    if (restoration.current === null) return;
    history.scrollRestoration = restoration.current;
    restoration.current = null;
  }
  useLayoutEffect(() => {
    if (!boardVisible) window.scrollTo(0, 0);
    else if (boardScroll.current !== null)
      window.scrollTo(0, boardScroll.current);
  }, [boardVisible]);
  useEffect(() => {
    if (phase === "board") releaseScroll();
  }, [phase]);
  const [quiet, setQuiet] = useState(true);
  const [volume, setVolume] = useState(65);
  const pending = useRef(false);
  const destination = (app: StartApp) =>
    home + (home.includes("?") ? "&" : "?") + "app=" + app;
  useEffect(() => {
    const sync = () => {
      const legacy = new URL(location.href).searchParams.get("app");
      if (legacy === "docs" || legacy === "examples") {
        location.replace(
          legacy === "docs" ? site + "/docs/installation" : examples,
        );
        return;
      }
      const app = parseApp();
      if (app || surface.current?.hidden || pending.current) holdScroll();
      pending.current = false;
      if (app) setLaunchId(app);
      navigate(app);
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      releaseScroll();
    };
  }, [navigate, site, examples]);
  useEffect(() => {
    if (phase === "detail") pending.current = false;
  }, [phase]);
  function open(event: MouseEvent<HTMLAnchorElement>, app: StartApp) {
    if (!followsHere(event)) return;
    event.preventDefault();
    if (phase !== "board" && phase !== "board-enter") return;
    holdScroll();
    // A second click during entrance replaces the unseen destination.
    if (pending.current)
      history.replaceState({ paneStart: true }, "", destination(app));
    else history.pushState({ paneStart: true }, "", destination(app));
    pending.current = true;
    setLaunchId(app);
    navigate(app);
  }
  function back() {
    if (phase !== "detail") return;
    if (history.state?.paneStart) history.back();
    else {
      history.replaceState(null, "", home);
      navigate(null);
    }
  }
  const gallery = (
    <section
      className={s.featured}
      hidden={!boardVisible || (editing && !children)}
      aria-label="Featured examples"
    >
      <div className={s.row}>
        <h2>Examples</h2>
        <a href={examples}>
          View more <CommandIcon path="M3 12h18m-8-8 8 8-8 8" />
        </a>
      </div>
      <div className={s.covers}>
        {featured.map(([id, name, type]) => (
          <article key={id}>
            <a href={exampleHref?.(id) ?? examples + "/" + id}>
              <ExampleArt id={id} />
              <small>{type}</small>
              <strong>{name}</strong>
            </a>
            <button
              type="button"
              aria-label={
                pinned.has("example-" + id)
                  ? "Find " + name + " on board"
                  : "Pin " + name + " to board"
              }
              title={
                pinned.has("example-" + id) ? "Find on board" : "Pin to board"
              }
              onClick={() => {
                const key = "example-" + id;
                if (pinned.has(key)) {
                  const tile = surface.current?.querySelector<HTMLElement>(
                    '[data-tile="' + key + '"]',
                  );
                  tile?.focus({ preventScroll: true });
                  tile?.scrollIntoView({ block: "center" });
                } else {
                  edit({ type: "pin", id: key });
                  requestAnimationFrame(revealPin);
                }
              }}
            >
              <CommandIcon
                path={
                  pinned.has("example-" + id)
                    ? "M4 12l5 5L20 6"
                    : "m14 2 8 8m-9-7-5 6-4 1 10 10 1-4 6-7M9 15l-7 7"
                }
              />
            </button>
          </article>
        ))}
      </div>
    </section>
  );
  return (
    <Theme
      mode="dark"
      accent={palette.accent}
      className={s.desktop}
      data-landing={children ? "" : undefined}
    >
      {!children && (
        <div
          className={s.wallpaper}
          aria-hidden="true"
          hidden={!boardVisible}
        />
      )}
      <header className={s.header}>
        <a href={home} className={s.brand}>
          <Mark />
          Pane UI
        </a>
        <nav aria-label="Quick links">
          <a href={site + "/docs"}>Docs ↗</a>
          <a className={s.galleryLink} href={examples}>
            Examples
          </a>
          <a href="https://github.com/ajmalhassan/pane-ui">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill="currentColor"
            >
              <path d="M12 .6a11.7 11.7 0 0 0-3.7 22.8c.6.1.8-.3.8-.6v-2.3c-3.3.7-4-1.4-4-1.4-.5-1.4-1.3-1.8-1.3-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.3-3.2-.2-.3-.6-1.5.1-3.2 0 0 1-.3 3.3 1.2a11 11 0 0 1 6 0C17.5 4.6 18.5 5 18.5 5c.7 1.7.3 2.9.1 3.2.8.8 1.3 1.9 1.3 3.2 0 4.6-2.8 5.6-5.5 5.9.5.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A11.7 11.7 0 0 0 12 .6Z" />
            </svg>
            GitHub ↗
          </a>
        </nav>
        {!children && <Clock />}
      </header>
      <main id="main" className={s.main}>
        {children && (
          <div hidden={!boardVisible} inert={editing}>
            {children}
            {gallery}
          </div>
        )}
        <div
          data-motion-off={!speed || undefined}
          style={{ "--tile-speed": speed || 1 } as React.CSSProperties}
          id="board"
          hidden={!boardVisible}
          ref={surface}
          className={s.launcher}
          data-editing={editing || undefined}
        >
          {children ? (
            <div className={s.row} inert={editing}>
              <h2>Tile playground</h2>
              <MotionRates
                label="Web tile motion"
                className={s.rates}
                speed={speed}
                rate={rate}
              />
            </div>
          ) : (
            <header className={s.startIntro}>
              <h1 className={s.startHeading}>Pane UI</h1>
              <p className={s.intro}>
                A Windows Phone UI library for React and React Native.
              </p>
              <a className={s.tryLauncher} href={site + "/phone/launcher"}>
                Try the launcher
                <CommandIcon path="M3 12h18m-8-8 8 8-8 8" />
              </a>
            </header>
          )}
          {!children && (
            <MotionRates
              label="Web tile motion"
              className={s.rates}
              speed={speed}
              rate={rate}
            />
          )}
          <TileMotion
            className={s.motion}
            labels={{
              pause: (
                <span>
                  Pause<span> tile flips</span>
                </span>
              ),
              resume: (
                <span>
                  Resume<span> tile flips</span>
                </span>
              ),
              reduced: (
                <span>
                  Reduced<span> motion is on</span>
                </span>
              ),
            }}
          >
            <EditableTileBoard
              className={board.layout.length <= 7 ? s.single : undefined}
              tiles={startTiles}
              layout={board.layout}
              columns={6}
              joined
              sections={[
                { start: 0 },
                { start: 7 },
                { start: 11, fullWidth: true },
              ]}
              sequence={{
                ...boardProps,
                mode: startWave,
                duration: undefined,
                viewportRef: surface,
                selectedId:
                  phase === "board-exit" ? launchId ?? undefined : undefined,
                speed,
                ...links.exit,
              }}
              aria-label="Board tiles"
              editing={editing}
              onEditingChange={arrange}
              selectedId={selected}
              onSelect={(id) => {
                select(id);
                say("");
              }}
              onEdit={edit}
              link={({ id, app, path, example }) =>
                app
                  ? {
                      href: destination(app),
                      ref: triggerRef(app),
                      onClick: (event) => open(event, app),
                    }
                  : {
                      onClick: (event) => links.follow(event, id),
                      href: path
                        ? site + "/docs/" + path
                        : example
                          ? exampleHref?.(example) ?? examples + "/" + example
                          : examples,
                    }
              }
              face={(tile, span) => ({
                ...startFace(tile, span),
                "aria-label": editing ? tile.label : "Open " + tile.label,
              })}
              labels={{
                resize: (tile, span) =>
                  "Make " + tile.label + " " + sizeName(span),
              }}
              empty={<Button onClick={openPicker}>Pin your first tile</Button>}
            />
            <div className={s.toolbar} inert={editing}>
              <button
                type="button"
                ref={editButton}
                onClick={() => {
                  arrange(true);
                  const tile = surface.current?.querySelector<HTMLElement>(
                    '[data-tile="' + selected + '"]',
                  );
                  tile?.focus({ preventScroll: true });
                  tile?.scrollIntoView({ block: "nearest" });
                }}
              >
                <CommandIcon path="m4 15 12-12 5 5-12 12-6 1zM13 6l5 5" />
                Edit tiles
              </button>
              <button
                type="button"
                disabled={!available.length}
                onClick={openPicker}
              >
                <CommandIcon path="M12 2v20M2 12h20" />
                Pin tiles
              </button>
              <Palette {...palette} />
            </div>
          </TileMotion>
          <Transition
            className={s.dock}
            show={editing}
            preset="slide"
            duration={speed ? 185 / speed : 0}
            direction={editing ? "forward" : "backward"}
          >
            <div
              className={s.dockInner}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  arrange(false);
                  requestAnimationFrame(() => editButton.current?.focus());
                }
              }}
            >
              <div className={s.guidance}>
                {!message && (
                  <strong>
                    {startTiles.find((tile) => tile.id === selected)?.label ??
                      "Tile board"}
                  </strong>
                )}
                <p role="status">
                  {message ||
                    (selected
                      ? "Drag to move. Use the corners to resize or unpin."
                      : "Pin a tile or reset the board to get going.")}
                </p>
              </div>
              <AppBar
                role="group"
                aria-label="Arrange tiles"
                className={s.commands}
              >
                <AppBarAction
                  label="Pin"
                  aria-label="Pin tiles"
                  icon={<CommandIcon path="M12 2v20M2 12h20" />}
                  disabled={!available.length}
                  onClick={openPicker}
                />
                <AppBarAction
                  label="Earlier"
                  icon={<CommandIcon path="M3 12h18M11 4l-8 8 8 8" />}
                  aria-disabled={selectedIndex <= 0}
                  onClick={() =>
                    edit({
                      type: "reorder",
                      id: selected,
                      index: selectedIndex - 1,
                    })
                  }
                />
                <AppBarAction
                  label="Later"
                  icon={<CommandIcon path="M3 12h18M13 4l8 8-8 8" />}
                  aria-disabled={
                    selectedIndex < 0 ||
                    selectedIndex === board.layout.length - 1
                  }
                  onClick={() =>
                    edit({
                      type: "reorder",
                      id: selected,
                      index: selectedIndex + 1,
                    })
                  }
                />
                <AppBarAction
                  label="Undo"
                  icon={<CommandIcon path="M3 10h10q8 0 8 9M10 3l-7 7 7 7" />}
                  aria-disabled={!board.canUndo}
                  onClick={() => {
                    if (!board.canUndo) return;
                    board.undo();
                    say(
                      board.save()
                        ? "Change undone."
                        : "Storage unavailable. Changes last for this visit.",
                    );
                  }}
                />
                <AppBarAction
                  label="Reset"
                  aria-label="Reset board"
                  icon={<CommandIcon path="M3 3v7h7M3 10a9 9 0 1 1 1 8" />}
                  onClick={() => {
                    select("people");
                    say(
                      board.reset()
                        ? "Default layout restored."
                        : "Could not clear saved layout.",
                    );
                  }}
                />
                <AppBarAction
                  label="Done"
                  icon={<CommandIcon path="m2 12 7 7L22 5" />}
                  onClick={() => {
                    arrange(false);
                    requestAnimationFrame(() =>
                      editButton.current?.focus({ preventScroll: true }),
                    );
                  }}
                />
              </AppBar>
            </div>
          </Transition>
          {!editing && board.restore === "invalid" && (
            <p role="status">Could not load the saved layout.</p>
          )}
        </div>
        <PhonePage
          {...transitionProps}
          className={s.app}
          preset={launcherPreset(current ?? "")}
          speed={speed}
        >
          <PhonePart part="title" className={s.appHeading}>
            <span className={s.backSlot}>
              <BackButton
                onClick={back}
                label="Back to board"
                disabled={phase !== "detail"}
              />
            </span>
            <h1 tabIndex={-1} ref={headingRef}>
              {current ? appNames[current] : ""}
            </h1>
          </PhonePart>
          <PhonePart part="content">
            <StartAppViews
              photo={photo}
              site={site}
              app={current}
              quiet={quiet}
              onQuietChange={setQuiet}
              volume={volume}
              onVolumeChange={setVolume}
            />
          </PhonePart>
        </PhonePage>
        {!children && gallery}
      </main>
      <Dialog
        open={picker}
        onOpenChange={setPicker}
        finalFocusRef={pinOpener}
        className={s.picker}
        title="Pin to board"
        onClose={revealPin}
      >
        <button
          type="button"
          className={s.closePicker}
          onClick={() => setPicker(false)}
          aria-label="Close"
        >
          <CommandIcon path="M4 4l16 16M4 20 20 4" />
        </button>
        {["Examples", "Board tiles"].map((group) => {
          const choices = available.filter(
            (tile) => Boolean(tile.example) === (group === "Examples"),
          );
          return (
            choices.length > 0 && (
              <div key={group} className={s.pinList}>
                <h3>{group}</h3>
                {choices.map((tile) => (
                  <button
                    key={tile.id}
                    type="button"
                    onClick={() => edit({ type: "pin", id: tile.id })}
                    aria-label={"Pin " + tile.label}
                  >
                    <PinArt tile={tile} />
                    {tile.label}
                  </button>
                ))}
              </div>
            )
          );
        })}
      </Dialog>
      {/* Keep the page height stable during a drag at the bottom of the board. */}
      <footer className={s.footer} inert={editing}>
        <a href={site + "/about"}>About Pane UI</a>
        <a href={site + "/examples/start#source"}>View source</a>
        <a href={site + "/docs/tile-editor"}>Tile editor guide</a>
      </footer>
    </Theme>
  );
}

function PinArt({ tile }: { tile: StartTile }) {
  const face = startFace(tile, { columns: 1, rows: 1 });
  return (
    <span
      aria-hidden="true"
      className={s.pinArt + " " + (face.className ?? "")}
      data-tile={tile.id}
      data-icon-only="true"
      style={face.style}
    >
      {face.artwork ?? face.children}
    </span>
  );
}
