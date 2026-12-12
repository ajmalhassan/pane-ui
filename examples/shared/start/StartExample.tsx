"use client";
import {
  useId,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
  type ComponentType,
} from "react";
import {
  Theme,
  TileBoard,
  BoardLink,
  TileMotion,
  FlipArtwork,
  useTileNavigation,
  Transition,
  BackButton,
} from "@pane-ui/react";
import { Glyph } from "./Glyph";
import { featured, ExampleArt } from "./ExampleArt";
import { Mark } from "./Mark";
import { PeopleArtwork } from "./StartArtwork";
import {
  StartAppViews,
  type PhotoProps,
  appNames,
  type StartApp,
} from "./StartAppViews";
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
}: {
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
  } = useTileNavigation<StartApp>();
  const everyday = useId();
  const build = useId();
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
      pending.current = false;
      navigate(parseApp());
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [navigate, site, examples]);
  useEffect(() => {
    if (phase === "detail") pending.current = false;
  }, [phase]);
  function open(event: MouseEvent<HTMLAnchorElement>, app: StartApp) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    if (phase !== "board" && phase !== "board-enter") return;
    // A second click during entrance replaces the unseen destination.
    if (pending.current)
      history.replaceState({ paneStart: true }, "", destination(app));
    else history.pushState({ paneStart: true }, "", destination(app));
    pending.current = true;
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
  function tile(
    app: StartApp | "docs" | "examples",
    className: string,
    body: ReactNode,
    label: string = app in appNames ? appNames[app as StartApp] : app,
  ) {
    const art = app === "people" || app === "photos";
    const link =
      app === "docs" || app === "examples"
        ? { href: app === "docs" ? site + "/docs/installation" : examples }
        : {
            href: destination(app),
            onClick: (event: MouseEvent<HTMLAnchorElement>) => open(event, app),
            ref: triggerRef(app),
          };
    return (
      <BoardLink
        {...link}
        label={label}
        aria-describedby={art || app === "music" ? everyday : build}
        aria-label={`Open ${label}`}
        className={className}
        bodyClassName={s.tileBody}
        labelClassName={s.tileLabel}
        artwork={art ? body : undefined}
      >
        {art ? undefined : body}
      </BoardLink>
    );
  }
  const groups = [
    {
      label: "everyday",
      labelId: everyday,
      rows: [
        "people people photos photos photos photos",
        "people people photos photos photos photos",
        "motion music music music music theme",
        "buttons music music music music accessibility",
      ],
      items: [
        {
          id: "people",
          content: tile("people", s.people, <PeopleArtwork />),
        },
        {
          id: "photos",
          content: tile(
            "photos",
            s.photos,
            <FlipArtwork
              front={<span className={s.football} />}
              back={<span className={s.weddingTile} />}
              delay={2}
              duration={17}
            />,
          ),
        },
        {
          id: "music",
          content: tile(
            "music",
            s.music,
            <>
              <span className={s.musicArt} />
              <span className={s.track}>
                <strong>Everything at Once</strong>
                <span>Lenka</span>
              </span>
              <span className={s.playIcon} aria-hidden="true">
                ▷
              </span>
            </>,
            "music",
          ),
        },
        ...(
          [
            ["motion", "motion", "arrow", "Motion"],
            ["theme", "theme", "sun", "Themes"],
            ["buttons", "buttons", "code", "Buttons"],
            [
              "accessibility",
              "accessibility-support",
              "people",
              "Accessibility",
            ],
          ] as const
        ).map(([id, path, icon, label]) => ({
          id,
          content: (
            <BoardLink
              label={label}
              iconOnly
              href={`${site}/docs/${path}`}
              className={s.shortcut}
              data-shortcut={id}
              aria-label={`Open ${label}`}
              title={label}
            >
              <Glyph name={icon} size={36} />
            </BoardLink>
          ),
        })),
      ],
    },
    {
      label: "build",
      labelId: build,
      rows: [
        "docs docs docs docs components components",
        "docs docs docs docs components components",
        "examples examples phone phone phone phone",
        "examples examples phone phone phone phone",
      ],
      items: [
        {
          id: "docs",
          content: tile(
            "docs",
            s.docs,
            <>
              <Glyph name="code" size={64} />
              <strong className={s.word}>build something.</strong>
            </>,
            "docs",
          ),
        },
        {
          id: "components",
          content: tile(
            "components",
            s.components,
            <span className={s.miniSquares}>
              <i />
              <i />
              <i />
              <i />
            </span>,
          ),
        },
        {
          id: "examples",
          content: tile(
            "examples",
            s.examples,
            <>
              <Glyph name="mail" size={54} />
            </>,
          ),
        },
        {
          id: "phone",
          content: tile(
            "phone",
            s.phone,
            <>
              <span className={s.miniPhone}>
                <span>NOKIA</span>
                <i />
                <b>⊞</b>
              </span>
              <span className={s.phoneText}>
                Lumia 520<small>cyan. of course.</small>
              </span>
            </>,
          ),
        },
      ],
    },
  ];
  return (
    <Theme mode="dark" accent="blue" className={s.desktop}>
      <header className={s.header}>
        <a href={home} className={s.brand}>
          <Mark />
          Pane UI
        </a>
        <nav aria-label="Quick links">
          <a href="https://github.com/ajmalhassan/pane-ui">GitHub ↗</a>
          <a href={site + "/docs"} className={s.docsLink}>
            Docs ↗
          </a>
        </nav>
      </header>
      <main id="main" className={s.main}>
        <TileMotion className={s.motion}>
          <div hidden={!boardVisible}>
            <header className={s.startIntro}>
              <h1 className={s.startHeading}>start</h1>
              <p className={s.intro}>
                A React component library inspired by Windows Phone.
              </p>
            </header>
            <TileBoard groups={groups} {...boardProps} />
          </div>
          <Transition {...transitionProps} className={s.app}>
            <div className={s.appHeading}>
              <span className={s.backSlot}>
                <BackButton
                  onClick={back}
                  label="Back to Start"
                  disabled={phase !== "detail"}
                />
              </span>
              <h1 tabIndex={-1} ref={headingRef}>
                {current ? appNames[current] : ""}
              </h1>
            </div>
            <StartAppViews
              photo={photo}
              site={site}
              app={current}
              quiet={quiet}
              onQuietChange={setQuiet}
              volume={volume}
              onVolumeChange={setVolume}
            />
          </Transition>
        </TileMotion>
        <section
          className={s.featured}
          hidden={!boardVisible}
          aria-label="Featured examples"
        >
          <div className={s.row}>
            <h2>examples</h2>
            <a href={examples}>
              View more <span aria-hidden="true">→</span>
            </a>
          </div>
          <div className={s.covers}>
            {featured.map(([id, name, type]) => (
              <a key={id} href={exampleHref?.(id) ?? examples + "/" + id}>
                <ExampleArt id={id} />
                <small>{type}</small>
                <strong>{name}</strong>
              </a>
            ))}
          </div>
        </section>
      </main>
      <footer className={s.footer}>
        <span>Built with the components you’re exploring.</span>
        <a href={site + "/about"}>About Pane UI →</a>
        <span>0.1 / alpha</span>
      </footer>
    </Theme>
  );
}
