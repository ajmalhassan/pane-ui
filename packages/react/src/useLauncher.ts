"use client";
import {
  useCallback,
  useEffect,
  useRef,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useNavigation, type StartSurfaceProps } from "./phoneNavigation.js";
import {
  alphabetKeys,
  type AppShortcut,
  launcherCatalog,
  beginTileMove,
  groupPins,
  readStartOptions,
  pinSizes,
  pruneFolders,
  type StartOptions,
  type StartFolder,
  editPins,
  indexApps,
  type LauncherApp,
} from "./launcherModel.js";
import { placeTiles } from "./TileEditor.js";
import type { TileEditAction, TileLayout } from "./TileEditor.js";
export interface LauncherArtState {
  active: boolean;
  size: "small" | "medium" | "wide";
}
const defaults = readStartOptions();
export interface LauncherSurfaceProps<T extends LauncherApp> {
  options?: StartOptions;
  onOptionsChange?: (options: StartOptions) => void;
  /** Optional launcher settings entry and host-managed app details. */
  settingsId?: string;
  appDetails?: (app: T) => Promise<void>;
  getShortcuts?: (app: T) => Promise<AppShortcut[]>;
  launchShortcut?: (app: T, id: string) => Promise<void>;
  /** An image or illustration filling the board behind the tile faces. */
  wallpaper?: ReactNode;
  apps: readonly T[];
  pins: TileLayout;
  onPinsChange: (pins: TileLayout) => void;
  presence: StartSurfaceProps;
  page: "start" | "apps";
  /** Increment when Home is pressed to clear search and dismiss overlays. */
  homeRequest?: number;
  onPageChange: (page: "start" | "apps") => void;
  renderArt: (
    app: T,
    where: "list" | "tile",
    state: LauncherArtState,
  ) => ReactNode;
  /** Override the accent ink for captions over custom artwork, such as shaded photos. */
  captionColor?: (app: T) => string | undefined;
  /** A whole-tile preview. Small tiles always show their icon. */
  renderBack?: (app: T) => {
    back: ReactNode;
    motion?: "turn" | "bounce" | "windup";
    hold?: number;
    delay?: number;
  } | null;
  /** External launches resolve when the user returns to the shell. */
  launchExternal?: (app: T) => Promise<void>;
  external?: (app: T) => boolean;
}
export function useLauncher<T extends LauncherApp>({
  options = defaults,
  onOptionsChange,
  settingsId,
  appDetails,
  getShortcuts,
  launchShortcut,
  wallpaper,
  apps: source,
  pins,
  onPinsChange,
  presence,
  page,
  homeRequest,
  onPageChange,
  renderArt,
  renderBack,
  launchExternal,
  external,
}: LauncherSurfaceProps<T>) {
  const nav = useNavigation();
  const [term, search] = useState("");
  const [editing, edit] = useState(false);
  const [selection, select] = useState("");
  const [jump, showLetters] = useState(false);
  const [pending, launch] = useState<T>();
  const [notice, report] = useState("");
  const [returnPhase, setReturnPhase] = useState<"prepared" | "entering">();
  const returning = returnPhase === "entering";
  const prepared = returnPhase === "prepared";
  const busy = useRef(false);
  // A system task switcher may expose the shell before the launch promise
  // resolves. Restore its pixels underneath, keeping the visit locked.
  const prepareReturn = useCallback(() => {
    if (busy.current) setReturnPhase("prepared");
    return busy.current;
  }, []);
  const visit = useRef(0);
  const { shown: apps, concealed } = useMemo(
    () => launcherCatalog(source, options, settingsId),
    [source, options, settingsId],
  );
  const [menu, setMenu] = useState<string | null>(null);
  const [alias, setAlias] = useState("");
  const [shortcuts, setShortcuts] = useState<AppShortcut[]>([]);
  const shortcut = useRef<string | null>(null);
  const inventory = useMemo(
    () => new Map(apps.map((app) => [app.id, app])),
    [apps],
  );
  const actionApp = menu ? inventory.get(menu) : undefined;
  function manage(app: T) {
    setAlias(app.label);
    setMenu(app.id);
    setShortcuts([]);
    if (external?.(app) && getShortcuts) {
      const request = ++requests.current;
      void getShortcuts(app)
        .then((rows) => {
          if (request === requests.current) setShortcuts(rows);
        })
        .catch(() => {
          if (request === requests.current) setShortcuts([]);
        });
    }
  }
  const requests = useRef(0);
  const closeMenu = useCallback(() => {
    requests.current++;
    setMenu(null);
    setShortcuts((prev) => (prev.length ? [] : prev));
  }, []);
  function saveLabel() {
    if (!actionApp || options.locked) return;
    const label = alias.trim();
    const { id } = actionApp;
    const labels = { ...options.labels, [id]: label };
    if (!label || source.find((a) => a.id === id)?.label === label)
      delete labels[id];
    onOptionsChange?.({ ...options, labels });
    search("");
    closeMenu();
  }
  function hide(app: T) {
    if (app.id === settingsId || options.locked) return;
    const hidden = options.hidden.includes(app.id)
      ? options.hidden.filter((id) => id !== app.id)
      : [...options.hidden, app.id];
    onOptionsChange?.({ ...options, hidden });
    search("");
    closeMenu();
  }
  function runShortcut(id: string) {
    if (!launchShortcut || !actionApp || !launchExternal) return;
    shortcut.current = id;
    closeMenu();
    launch(actionApp);
  }
  const [folder, setFolder] = useState<StartFolder | null>(null);
  const [composing, compose] = useState(false);
  const [compact, collapse] = useState(false);
  const [above, anchor] = useState(false);
  const [travelling, travel] = useState(false);
  const [undo, setUndo] = useState<{
    from: TileLayout;
    to: TileLayout;
    options: StartOptions;
  } | null>(null);
  const available = useMemo(
    () => pins.filter((item) => inventory.has(item.id)),
    [pins, inventory],
  );
  const visible = useMemo(
    () => groupPins(available, options.folders),
    [available, options.folders],
  );
  const folderFor = (id: string) =>
    options.folders.find((item) => item.ids.includes(id));
  function members(item: StartFolder) {
    return item.ids.flatMap((id) => {
      const app = inventory.get(id);
      return app ? [app] : [];
    });
  }
  function cover(id: string) {
    const item = folderFor(id);
    return (
      item?.ids.find((key) => visible.some((tile) => tile.id === key)) ?? id
    );
  }
  const groups = useMemo(() => indexApps(apps, term), [apps, term]);
  const start = page === "start";
  const moveRef = useRef<ReturnType<typeof beginTileMove>>(null);
  const [draft, setDraft] = useState<TileLayout | null>(null);
  const hasWallpaper = !!wallpaper;
  const backdrop = useMemo(() => {
    const map = new Map<
      string,
      { row: number; column: number; rows: number }
    >();
    if (!hasWallpaper || !options.wallpaper) return map;
    const lines = placeTiles(draft ?? visible, options.columns);
    lines.forEach((line, row) =>
      line.split(" ").forEach((id, column) => {
        if (id !== "." && !map.has(id))
          map.set(id, { row, column, rows: lines.length });
      }),
    );
    return map;
  }, [hasWallpaper, options.wallpaper, draft, visible, options.columns]);
  const interactive = nav.active && !pending && !returning;
  const eligible = start && interactive && !jump && !folder && !options.locked;
  function save(next: TileLayout) {
    if (next === pins || options.locked) return;
    setUndo({ from: pins, to: next, options });
    onPinsChange(next);
    if (next.length < pins.length && options.folders.length)
      onOptionsChange?.(pruneFolders(options, next));
  }
  function revert() {
    if (!undo || undo.to !== pins || options.locked) return;
    onPinsChange(undo.from);
    onOptionsChange?.({ ...options, folders: undo.options.folders });
    setUndo(null);
    closeEditor();
  }
  function lift(id: string) {
    if (!eligible || moveRef.current) return null;
    const session = beginTileMove(visible, id, options.columns);
    if (!session) return null;
    report("");
    moveRef.current = session;
    collapse(true);
    travel(false);
    anchor(false);
    edit(true);
    select(id);
    setDraft(visible);
    return session.origin;
  }
  function shift(dx: number, dy: number) {
    const session = moveRef.current;
    if (session && Math.abs(dx) + Math.abs(dy) > 0.065 && !session.moved) {
      session.moved = true;
      travel(true);
    }
    if (session?.move(dx, dy)) setDraft(session.preview);
  }
  function release(commit: boolean, lower = false) {
    anchor(lower);
    travel(false);
    const session = moveRef.current;
    moveRef.current = null;
    setDraft(null);
    if (!commit || !eligible || !session) return;
    const next = session.merge(pins);
    save(next);
  }
  useEffect(() => {
    moveRef.current = null;
    setDraft(null);
  }, [visible, eligible, options.columns]);
  const closeEditor = useCallback(() => {
    moveRef.current = null;
    setDraft(null);
    anchor(false);
    travel(false);
    closeMenu();
    collapse(false);
    setFolder(null);
    compose(false);
    edit(false);
    select("");
  }, [closeMenu]);
  useEffect(() => {
    if (menu && !inventory.has(menu)) setMenu(null);
    if (folder && !folder.ids.some((id) => inventory.has(id))) closeEditor();
    if (selection && !inventory.has(selection)) {
      select("");
      edit(false);
      setFolder(null);
    }
  }, [inventory, selection, menu, folder, closeEditor]);
  const previousHome = useRef(homeRequest);
  useEffect(() => {
    if (previousHome.current === homeRequest) return;
    previousHome.current = homeRequest;
    // Home may switch panes while the outgoing app list is returning.
    // Its entry callback no longer owns Start. Invalidate that visit.
    visit.current++;
    busy.current = false;
    shortcut.current = null;
    launch(undefined);
    setReturnPhase(undefined);
    closeEditor();
    showLetters(false);
    search("");
    report("");
  }, [homeRequest, closeEditor]);
  function change(next: "start" | "apps") {
    closeEditor();
    showLetters(false);
    report("");
    onPageChange(next);
  }
  useEffect(() => {
    if (!nav.active) return;
    return nav.onBack(() => {
      if (!interactive) return true;
      if (menu !== null) closeMenu();
      else if (folder) closeEditor();
      else if (jump) showLetters(false);
      else if (editing) closeEditor();
      else if (!start && term) search("");
      else if (!start) change("start");
      else return false;
      return true;
    });
  });
  function update(action: TileEditAction) {
    if (action.type === "reorder") {
      const index = visible.findIndex((item) => item.id === action.id);
      const target = visible[action.index];
      if (index < 0 || !target || index === action.index) return;
      const ordered = editPins(visible, action, apps);
      const shown = new Set(visible.map((item) => item.id));
      let i = 0;
      save(pins.map((item) => (shown.has(item.id) ? ordered[i++] : item)));
      return;
    }
    save(editPins(pins, action, apps));
  }
  function pin(id: string) {
    if (options.locked && !pins.some((p) => p.id === id)) {
      report("Start layout is locked");
      return;
    }
    update({ type: "pin", id });
    change("start");
  }
  function details(app: T) {
    closeMenu();
    void appDetails?.(app).catch(() => report("Could not open app info"));
  }
  function showSettings() {
    if (!interactive) return;
    const app = inventory.get(settingsId ?? "");
    if (app) {
      closeEditor();
      nav.navigate(app.id, { selectedId: app.id });
    }
  }
  function configure(item?: StartFolder) {
    setFolder(item ?? { name: "", ids: [selection] });
    compose(true);
    edit(false);
  }
  function saveFolder(remove = false) {
    if (!folder || !onOptionsChange || options.locked) return;
    const folders = options.folders.filter(
      (item) => !item.ids.includes(folder.ids[0]),
    );
    if (!remove) folders.push(folder);
    onOptionsChange(readStartOptions({ ...options, folders }));
    setUndo(null);
    closeEditor();
  }
  function openMember(app: T) {
    closeEditor();
    launchApp(app);
  }
  function open(app: T) {
    if (!editing && start) {
      const item = folderFor(app.id);
      if (item) {
        setFolder(item);
        return;
      }
    }
    launchApp(app);
  }
  function launchApp(app: T) {
    if (editing) {
      collapse(false);
      select(app.id);
      return;
    }
    if (!interactive) return;
    report("");
    if (launchExternal && external?.(app)) {
      launch(app);
      return;
    }
    nav.navigate(app.id, { selectedId: app.id });
  }
  function exited() {
    if (!pending || !launchExternal) {
      presence.onExited();
      return;
    }
    if (busy.current) return;
    busy.current = true;
    const token = ++visit.current;
    const id = shortcut.current;
    void Promise.resolve()
      .then(() => {
        if (token !== visit.current) return;
        return id !== null && launchShortcut
          ? launchShortcut(pending, id)
          : launchExternal(pending);
      })
      .catch(() => {
        if (token === visit.current) report("Could not open " + pending.label);
      })
      .finally(() => {
        if (token !== visit.current) return;
        shortcut.current = null;
        busy.current = false;
        setReturnPhase((phase) =>
          phase === "prepared" ? undefined : "entering",
        );
        launch(undefined);
      });
  }
  const motion = {
    ...presence,
    show: presence.show && (!pending || prepared),
    selectedId: pending?.id ?? presence.selectedId,
    onExited: exited,
    onEntered: () => {
      if (prepared) return;
      if (returning) setReturnPhase(undefined);
      else presence.onEntered();
    },
  };
  function tile(app: T, columns: number) {
    const size = columns === 1 ? "small" : columns === 4 ? "wide" : "medium";
    const active =
      start &&
      interactive &&
      !editing &&
      !options.pauseLive &&
      !folder &&
      nav.speed !== 0;
    return {
      active,
      art: renderArt(app, "tile", { size, active }),
      preview:
        options.pauseLive || folderFor(app.id) || size === "small"
          ? null
          : renderBack?.(app),
    };
  }
  const selected = inventory.get(selection);
  const selectedIndex = visible.findIndex((p) => p.id === selection);
  function cycleSize() {
    const size = visible[selectedIndex]?.span.columns;
    update({
      type: "resize",
      id: selection,
      span:
        size === 2
          ? pinSizes.small
          : size === 1
            ? pinSizes.wide
            : pinSizes.medium,
    });
  }
  function unpin() {
    if (options.locked) return;
    if (!folderFor(selection)) update({ type: "unpin", id: selection });
    else
      onOptionsChange?.({
        ...options,
        folders: options.folders.filter((f) => !f.ids.includes(selection)),
      });
    closeEditor();
  }
  const choices =
    folder && composing
      ? available
          .filter(
            (item) =>
              item.id !== folder.ids[0] &&
              (!folderFor(item.id) ||
                folderFor(item.id)?.ids.includes(folder.ids[0])),
          )
          .map((item) => inventory.get(item.id)!)
      : [];
  return {
    backdrop,
    menu,
    setMenu,
    manage,
    actionApp,
    shortcuts,
    runShortcut,
    alias,
    setAlias,
    hide,
    saveLabel,
    closeMenu,
    concealed,
    options,
    folder,
    folderFor,
    configure,
    composing,
    setFolder,
    saveFolder,
    choices,
    members,
    openMember,
    compact,
    collapse,
    above,
    cycleSize,
    unpin,
    travelling,
    cover,
    details,
    showSettings,
    canUndo: !!undo && undo.to === pins && !options.locked,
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
    pending,
    prepared,
    prepareReturn,
    notice,
    report,
    pagerDisabled: !interactive || editing || menu !== null || !!folder || jump,
    inventory,
    tile,
    visible: draft ?? visible,
    moving: draft ? selection : "",
    lift,
    shift,
    release,
    groups,
    alphabet: jump ? alphabetKeys(groups) : [],
    start,
    closeEditor,
    change,
    update,
    pin,
    open,
    exited,
    motion,
    selected,
    selectedIndex,
  };
}
