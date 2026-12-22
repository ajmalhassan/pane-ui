"use client";
import { surfaceTransition } from "./phoneMotion.js";
import type { PhonePreset, PhoneTransition } from "./phoneMotion.js";
import {
  createContext,
  memo,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
export interface StackHandle {
  home: () => boolean;
  back: () => boolean;
  exit: () => boolean;
}
export interface PageLink {
  transition?: PhoneTransition;
  selectedId?: string;
  continuum?: boolean;
}
export interface PhoneNavigation extends StackHandle {
  route: string;
  active: boolean;
  speed?: number;
  version?: "8.0" | "8.1";
  navigate: (route: string, link?: PageLink) => void;
  onBack: (handler: () => boolean) => () => void;
}
export interface StartSurfaceProps {
  show: boolean;
  appear: boolean;
  retainSpace: boolean;
  selectedId?: string;
  onEntered: () => void;
  onExited: () => void;
}
export interface PageStackProps {
  /** Supply a TileSequence on web or a TileBoard on native to own the first visit. */
  renderStart?: (
    navigation: PhoneNavigation,
    presence: StartSurfaceProps,
  ) => ReactNode;
  initialRoute: string;
  render: (route: string, navigation: PhoneNavigation) => ReactNode;
  preset?: (route: string) => Exclude<PhonePreset, "apps">;
  /** Resolved once per push. A link can override the default for both directions. */
  transitionFor?: (from: string, to: string) => PhoneTransition | undefined;
  onExit?: () => void;
  handle?: Ref<StackHandle>;
  enter?: boolean;
  speed?: number;
  version?: "8.0" | "8.1";
}
// Cache the last committed render result only for a retiring detail. The
// provider and motion host keep updating, as do the board and retained pages.
export const StackContent = memo(
  function StackContent({
    render,
    navigation,
  }: {
    render: PageStackProps["render"];
    navigation: PhoneNavigation;
    exiting: boolean;
  }) {
    return render(navigation.route, navigation);
  },
  (_, next) => next.exiting,
);

interface Entry {
  key: number;
  route: string;
  from?: PageLink;
}
type Change =
  | { kind: "push"; entry: Entry }
  | { kind: "pop" | "close" | "home" };
export const NavigationContext = createContext<PhoneNavigation | null>(null);
export function useNavigation() {
  const nav = useContext(NavigationContext);
  if (!nav) throw new Error("useNavigation requires a PageStack");
  return nav;
}

/** Register an open overlay with the nearest stack. Standalone overlays still work. */
export function usePhoneModal(open: boolean, dismiss: () => void) {
  const navigation = useContext(NavigationContext);
  useEffect(() => {
    if (open && navigation?.active)
      return navigation.onBack(() => {
        dismiss();
        return true;
      });
  }, [open, navigation, dismiss]);
}

/** Change a view in place. Keep its old content until the turn completes. */
export function usePhoneView<T>(initial: T) {
  const [view, setView] = useState(initial);
  const [requested, request] = useState(initial);
  const navigation = useContext(NavigationContext);
  return [
    view,
    request,
    {
      preset: "turnstile" as const,
      speed: navigation?.speed,
      version: navigation?.version,
      show: requested === view,
      onExited: () => setView(requested),
    },
  ] as const;
}

// A visit has an identity independent of its route. Only a completed exit
// mutates history. Each retained entry owns its scroll view and Back handlers.
export function usePageStack({
  initialRoute,
  renderStart,
  onExit,
  enter = false,
  speed,
  version,
  preset,
  transitionFor,
}: PageStackProps) {
  const parent = useContext(NavigationContext);
  const enabled = parent?.active ?? true;
  const rate = speed ?? parent?.speed;
  const profile = version ?? parent?.version;
  const smooth = renderStart && !profile && !preset;
  const [entries, setEntries] = useState<Entry[]>([
    { key: 0, route: initialRoute },
  ]);
  const [leaving, setLeaving] = useState<Change | null>(null);
  const [arriving, setArriving] = useState<Change | null>(
    enter ? { kind: "push", entry: entries[0] } : null,
  );
  const [returnLink, setReturn] = useState<PageLink>();
  const next = useRef(0);
  const handlers = useRef(new Map<number, Set<() => boolean>>());
  const top = entries[entries.length - 1];
  // The board can reverse its return from the current pose. Allow a tap as
  // soon as it is visible, but wait for rest before restoring focus.
  const returningBoard =
    !!renderStart &&
    top.key === 0 &&
    (arriving?.kind === "pop" || arriving?.kind === "home");
  const interactive = enabled && !leaving && (!arriving || returningBoard);
  const available = interactive && !arriving;
  function exit() {
    if (!onExit || leaving) return false;
    setArriving(null);
    setLeaving({ kind: "close" });
    return true;
  }
  function home() {
    if (entries.length === 1 || leaving) return false;
    setArriving(null);
    setLeaving({ kind: "home" });
    return true;
  }
  function back() {
    if (leaving) {
      if (leaving.kind === "push") {
        setLeaving(null);
        setArriving({ kind: "pop" });
        setReturn(leaving.entry.from);
      }
      return true;
    }
    const list = Array.from(handlers.current.get(top.key) ?? []);
    for (const consume of list.reverse()) if (consume()) return true;
    if (entries.length === 1) return exit();
    setArriving(null);
    setLeaving({ kind: "pop" });
    return true;
  }
  function exited() {
    if (!leaving) return;
    if (leaving.kind === "close") {
      onExit?.();
      return;
    }
    if (leaving.kind === "push") {
      setEntries([...entries, leaving.entry]);
      setReturn(undefined);
    } else {
      const keep = leaving.kind === "home" ? 1 : entries.length - 1;
      for (const removed of entries.slice(keep))
        handlers.current.delete(removed.key);
      setReturn(entries[keep].from);
      setEntries(entries.slice(0, keep));
    }
    setArriving(leaving);
    setLeaving(null);
  }
  const pages = entries.map((entry) => {
    const current = entry === top;
    const navigation: PhoneNavigation = {
      route: entry.route,
      active: current && interactive,
      speed: rate,
      version: profile,
      navigate: (route, link) => {
        if (!current || !interactive) return;
        const transition =
          link?.transition ??
          transitionFor?.(entry.route, route) ??
          (smooth && entry.key !== 0 && !transitionFor && !link?.continuum
            ? surfaceTransition
            : undefined);
        setArriving(null);
        setLeaving({
          kind: "push",
          entry: {
            key: ++next.current,
            route,
            from: transition ? { ...link, transition } : link,
          },
        });
      },
      onBack: (handler) => {
        const list = handlers.current.get(entry.key) ?? new Set();
        list.add(handler);
        handlers.current.set(entry.key, list);
        return () => {
          list.delete(handler);
        };
      },
      home,
      back,
      exit,
    };
    const action = leaving ?? arriving;
    const link =
      leaving?.kind === "push"
        ? leaving.entry.from
        : arriving?.kind === "pop" || arriving?.kind === "home"
          ? returnLink
          : entry.from;
    const direction =
      action?.kind === "push" ? ("forward" as const) : ("backward" as const);
    return {
      entry,
      navigation,
      current,
      // Home discards the entire branch. Even a hidden parent may refer
      // to an item removed by the action that sent the user home.
      exiting:
        (current && leaving?.kind === "pop") ||
        (entry.key !== 0 && leaving?.kind === "home"),
      page: {
        show: current && !leaving,
        retainSpace: true,
        appear: current && !!arriving,
        direction,
        preset:
          preset?.(entry.route) ?? (smooth ? ("smooth" as const) : undefined),
        version: profile,
        speed: rate,
        selectedId:
          leaving?.kind === "push" ||
          arriving?.kind === "pop" ||
          arriving?.kind === "home"
            ? link?.selectedId
            : undefined,
        continuum: link?.continuum,
        transition:
          action?.kind === "push" || action?.kind === "pop"
            ? link?.transition
            : undefined,
        onEntered: () => {
          if (current && arriving)
            setArriving((run) => (run === arriving ? null : run));
        },
        onExited: () => {
          if (current) exited();
        },
      },
    };
  });
  return { pages, home, back, exit, top, available };
}
