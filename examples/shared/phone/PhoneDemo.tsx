"use client";
import { PhonePage } from "@pane-ui/react/phone";
import {
  useLayoutEffect,
  useEffect,
  useReducer,
  useRef,
  useState,
} from "react";
import {
  StartPager,
  type StartPage,
  Pressable,
  Theme,
  TileMotion,
} from "@pane-ui/react";
import { AppsList, AppScreens, type Accent, type Message } from "./AppScreens";
import { StartScreen } from "./StartScreen";
import { PhoneIcon } from "./PhoneIcons";
import { initialNavigation, navigationReducer, type Screen } from "./state";
import s from "./phone.module.css";
export function PhoneDemo() {
  const [nav, dispatch] = useReducer(navigationReducer, initialNavigation);
  const [page, setPage] = useState<StartPage>("start");
  const [query, setQuery] = useState("");
  const positions = useRef([0, 0]);
  function changePage(next: StartPage) {
    if (nav.phase !== "idle") return;
    setPage(next);
    if (next === "start") setQuery("");
  }
  const [accent, setAccent] = useState<Accent>("blue");
  const [mode, setMode] = useState<"dark" | "light">("dark");
  const [messages, setMessages] = useState<Message[]>([]);
  const [person, setPerson] = useState("Maya Chen");
  const [photo, setPhoto] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const interacted = useRef(false);
  const visible = nav.phase === "idle" || nav.phase === "entering";
  function open(screen: Screen, trigger?: string) {
    interacted.current = true;
    if (screen === "apps") {
      if (nav.screen !== "start") dispatch({ type: "home" });
      changePage("apps");
      return;
    }
    if (nav.screen === "start")
      positions.current = Array.from(
        root.current?.querySelectorAll("[data-pane]") ?? [],
        (node) => node.scrollTop,
      );
    dispatch({ type: "open", screen, trigger });
  }
  useLayoutEffect(() => {
    if (nav.phase === "mounting") {
      if (scroll.current) scroll.current.scrollTop = 0;
      if (nav.screen === "start")
        root.current?.querySelectorAll("[data-pane]").forEach((el, i) => {
          el.scrollTop = positions.current[i] ?? 0;
        });
      dispatch({ type: "mounted" });
    }
  }, [nav.phase, nav.screen]);
  useEffect(() => {
    if (nav.phase !== "idle" || !interacted.current) return;
    const pane =
      nav.screen === "start"
        ? root.current?.querySelector<HTMLElement>('[data-pane="' + page + '"]')
        : root.current;
    const target = nav.focus
      ? Array.from(
          pane?.querySelectorAll<HTMLElement>("[data-phone-focus]") ?? [],
        ).find((el) => el.dataset.phoneFocus === nav.focus)
      : null;
    (target ?? pane?.querySelector<HTMLElement>("[data-phone-heading]"))?.focus(
      { preventScroll: true },
    );
    // Restore the trigger inside the phone without scrolling the hosting page.
    if (target && scroll.current && nav.screen !== "start") {
      const control = target.getBoundingClientRect();
      const viewport = scroll.current.getBoundingClientRect();
      if (control.bottom > viewport.bottom)
        scroll.current.scrollTop += control.bottom - viewport.bottom + 8;
      else if (control.top < viewport.top)
        scroll.current.scrollTop -= viewport.top - control.top + 8;
    }
  }, [nav.phase, nav.screen, nav.focus, page]);
  const back = () => {
    interacted.current = true;
    if (nav.screen === "start" && nav.phase === "idle" && page === "apps") {
      changePage("start");
      return;
    }
    dispatch({ type: "back" });
  };
  return (
    <TileMotion className={s.presentation}>
      <div
        className={s.device}
        ref={root}
        role="region"
        aria-label="Interactive Windows Phone demo"
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            back();
          }
        }}
      >
        <div className={s.bezel}>
          <span className={s.speaker} />
          <span className={s.brand}>NOKIA</span>
        </div>
        <Theme mode={mode} accent={accent} className={s.screen}>
          <div
            className={s.status}
            aria-label="Demo status: 9:41, connected, battery full"
          >
            <span className={s.signal}>
              <PhoneIcon name="signal" />
              <PhoneIcon name="wifi" />
            </span>
            <span>
              9:41 <i className={s.battery} />
            </span>
          </div>
          <div
            data-phone-viewport=""
            ref={scroll}
            className={s.viewport}
            data-phone-screen={nav.screen}
          >
            {nav.screen === "start" ? (
              <StartPager
                value={page}
                disabled={nav.phase !== "idle"}
                onValueChange={changePage}
                apps={
                  <PhonePage
                    preset="apps"
                    selectedId={nav.pending?.screen}
                    retainSpace
                    show={page !== "apps" || visible}
                    direction={nav.direction}
                    onEntered={() => dispatch({ type: "entered" })}
                    onExited={() => dispatch({ type: "exited" })}
                  >
                    <AppsList open={open} query={query} setQuery={setQuery} />
                  </PhonePage>
                }
                start={
                  <StartScreen
                    selectedId={nav.pending?.screen}
                    show={page !== "start" || visible}
                    direction={nav.direction}
                    onEntered={() => dispatch({ type: "entered" })}
                    onExited={() => dispatch({ type: "exited" })}
                    open={open}
                  />
                }
              />
            ) : (
              <PhonePage
                key={nav.screen}
                show={visible}
                direction={nav.direction}
                preset={
                  nav.screen === "people"
                    ? "hub"
                    : nav.screen === "conversation"
                      ? "drop"
                      : "auto"
                }
                selectedId={
                  nav.pending?.screen === "conversation" ? person : undefined
                }
                continuum={
                  nav.screen === "conversation" ||
                  nav.pending?.screen === "conversation"
                }
                className={s.app}
                onEntered={() => dispatch({ type: "entered" })}
                onExited={() => dispatch({ type: "exited" })}
              >
                <AppScreens
                  screen={nav.screen}
                  open={open}
                  accent={accent}
                  setAccent={setAccent}
                  mode={mode}
                  setMode={setMode}
                  messages={messages}
                  send={(m) => setMessages((current) => [...current, m])}
                  person={person}
                  setPerson={setPerson}
                  photo={photo}
                  setPhoto={setPhoto}
                />
              </PhonePage>
            )}
          </div>
        </Theme>
        <nav className={s.hardware} aria-label="Phone navigation">
          <Pressable
            aria-label="Phone back"
            onClick={back}
            disabled={
              nav.screen === "start" && page === "start" && nav.phase === "idle"
            }
          >
            <PhoneIcon name="back" />
          </Pressable>
          <Pressable
            aria-label="Phone Start"
            onClick={() => {
              interacted.current = true;
              setQuery("");
              setPage("start");
              dispatch({ type: "home" });
            }}
          >
            <PhoneIcon name="start" />
          </Pressable>
          <Pressable
            aria-label="Search phone applications"
            onClick={() => open("apps")}
          >
            <PhoneIcon name="search" />
          </Pressable>
        </nav>
      </div>
      <p className={s.caption}>
        Nokia Lumia 520 · Cyan
        <span>Swipe left for all apps · Esc goes back</span>
      </p>
    </TileMotion>
  );
}
export default PhoneDemo;
