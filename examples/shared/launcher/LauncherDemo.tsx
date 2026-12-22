"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  PhoneFrame,
  pageTransitions,
  PhonePart,
  AccentPicker,
  ToggleSwitch,
  SettingsPage,
  Button,
  phoneAccents,
  accentInk,
  accentNames,
  type PhoneAccent,
  type StackHandle,
} from "@pane-ui/react/phone";
import { LiveFace } from "@pane-ui/react/live";
import {
  LauncherSurface,
  readStartOptions,
  restoreStartSnapshot,
  pruneFolders,
  restorePins,
  editPins,
  type LauncherArtState,
} from "@pane-ui/react/launcher";
import { Glyph } from "@pane-ui/react/icons";
import type { TileLayout } from "@pane-ui/react";
import {
  phoneApps,
  launcherPreset,
  launcherMotion,
  messagePath,
  artworkInk,
  starterPins,
  classicPins,
  startSwitches,
  tilePreview,
  shoppingList,
  readLibrary,
  saveRecord,
  type LocalRecord,
} from "./model";
type App = (typeof phoneApps)[number];
import { WeatherTile } from "./WeatherApp";
import { Apps } from "./Apps";
import { Scene, Portrait } from "./Artwork";
import s from "./launcher.module.css";
import {
  MotionRates,
  useMotionSpeed,
  type MotionSpeed,
} from "../start/MotionSpeed";
const key = "pane.launcher.v1.";

function get(name: string) {
  try {
    return localStorage.getItem(key + name);
  } catch {
    return null;
  }
}
function art(
  app: App,
  where: "list" | "tile",
  now: Date | null,
  rows: LocalRecord[],
  { active, size }: LauncherArtState,
) {
  if (where === "tile" && size !== "small") {
    if (app.id === "people")
      return (
        <div className={s.faces}>
          {Array.from({ length: size === "wide" ? 18 : 9 }, (_, i) => (
            <div key={i}>
              {i === 2 || i === 6 || i === 13 ? (
                <LiveFace
                  motion="cell"
                  active={active}
                  axis={i === 6 ? "y" : "x"}
                  delay={i * 530}
                  hold={6600}
                  front={<Portrait index={i} />}
                  back={<Portrait index={i + 4} />}
                />
              ) : (
                <Portrait index={i} />
              )}
            </div>
          ))}
        </div>
      );
    if (app.id === "photos")
      return (
        <div className={s.cover}>
          <LiveFace
            active={active}
            motion="pan"
            front={<Scene variant={0} />}
            back={<Scene variant={1} />}
          />
        </div>
      );
    if (app.id === "weather") return <WeatherTile rows={rows} />;
    if (app.id === "shopping") {
      const { items, remaining, summary } = shoppingList(rows);
      if (items.length)
        return (
          <span className={s.shoppingTile}>
            <strong>{summary}</strong>
            <span>{remaining[0]?.title}</span>
          </span>
        );
    }
    if (app.id === "calendar")
      return (
        <div className={s.day}>
          <strong>{now?.getDate()}</strong>
          <div>
            {now?.toLocaleDateString("en-US", { weekday: "long" })}
            <br />
            {now?.toLocaleDateString("en-US", { month: "long" })}
          </div>
        </div>
      );
  }
  if (app.id === "messaging")
    return (
      <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
        <path fillRule="evenodd" d={messagePath} />
      </svg>
    );
  return <Glyph name={app.icon ?? "list"} />;
}
export function LauncherDemo({
  children,
  preview: previewMotion,
}: {
  children?: ReactNode;
  /** A self-contained session for trying the launcher without changing saved data. */
  preview?: MotionSpeed;
}) {
  const stack = useRef<StackHandle>(null);
  const [homeRequest, requestHome] = useState(0);
  const [page, setPage] = useState<"start" | "apps">("start");
  const [day, selectDay] = useState(() => new Date());
  const [rows, setRows] = useState<LocalRecord[]>([]);
  const [options, setOptions] = useState(() => readStartOptions());
  const [backup, setBackup] =
    useState<ReturnType<typeof restoreStartSnapshot>>(null);
  const [pins, setPins] = useState<TileLayout>(starterPins);
  const [accent, tint] = useState<PhoneAccent>("cobalt");
  const [light, setLight] = useState(false);
  const local = useMotionSpeed();
  const preview = !!previewMotion;
  const { speed, rate } = previewMotion ?? local;
  const [clock, tick] = useState<Date | null>(null);
  const [ready, hydrate] = useState(false);
  const [warning, warn] = useState("");
  const [alarm, ring] = useState<LocalRecord>();
  const apps = phoneApps;
  function home() {
    setPage("start");
    requestHome((n) => n + 1);
    stack.current?.home();
  }
  useEffect(() => {
    if (!preview) {
      setRows(readLibrary(get("records")));
      const saved = get("layout");
      if (saved)
        try {
          setPins(
            restorePins(JSON.parse(saved), phoneApps, true) ?? starterPins,
          );
        } catch {}
      try {
        setOptions(readStartOptions(JSON.parse(get("start") ?? "null")));
      } catch {}
      try {
        setBackup(
          restoreStartSnapshot(
            JSON.parse(get("backup") ?? "null"),
            phoneApps,
            true,
          ),
        );
      } catch {}
      const color = get("accent");
      if (color && Object.hasOwn(phoneAccents, color))
        tint(color as PhoneAccent);
      setLight(get("light") === "true");
      if (get("quiet") === "true") rate(0);
    }
    hydrate(true);
    tick(new Date());
    const id = setInterval(() => tick(new Date()), 10000);
    return () => clearInterval(id);
  }, [preview, rate]);
  useEffect(() => {
    if (!ready || preview) return;
    try {
      localStorage.setItem(
        key + "start",
        JSON.stringify(pruneFolders(options, pins)),
      );
      localStorage.setItem(key + "backup", JSON.stringify(backup));
      localStorage.setItem(key + "quiet", String(speed === 0));
      localStorage.setItem(key + "layout", JSON.stringify(pins));
      localStorage.setItem(key + "accent", accent);
      localStorage.setItem(key + "light", String(light));
      localStorage.setItem(key + "records", JSON.stringify(rows));
    } catch {
      warn("Storage unavailable. Changes are in memory.");
    }
  }, [rows, pins, accent, light, speed, ready, options, backup, preview]);
  useEffect(() => {
    if (!clock || alarm) return;
    const due = rows.find(
      (r) =>
        r.enabled &&
        r.id.startsWith("alarms/") &&
        new Date(r.when).getHours() === clock.getHours() &&
        new Date(r.when).getMinutes() === clock.getMinutes(),
    );
    if (due) {
      ring(due);
      setRows((prev) => saveRecord(prev, { ...due, enabled: false }));
    }
  }, [clock, rows, alarm]);
  const device = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Mobile browsers can resize only the visual viewport when the keyboard opens.
    const viewport = window.visualViewport;
    if (!viewport) return;
    const resize = () => {
      const style = device.current?.style;
      if (viewport.scale === 1 && viewport.height < window.innerHeight - 80)
        style?.setProperty("--phone-viewport", viewport.height + "px");
      else style?.removeProperty("--phone-viewport");
    };
    viewport.addEventListener("resize", resize);
    return () => viewport.removeEventListener("resize", resize);
  }, []);
  const [expanded, expand] = useState(false);
  const palette: PhoneAccent[] = [
    "cobalt",
    "cyan",
    "teal",
    "lime",
    "amber",
    "orange",
    "magenta",
    "violet",
  ];
  if (!palette.includes(accent)) palette[palette.length - 1] = accent;
  function showApps(focus = false) {
    home();
    setPage("apps");
    if (focus)
      requestAnimationFrame(() =>
        device.current
          ?.querySelector<HTMLInputElement>("input[type=search]")
          ?.focus({ preventScroll: true }),
      );
  }
  function switchPane(target: "apps" | "start") {
    if (target === "start") home();
    else showApps();
    device.current?.scrollIntoView({ block: "nearest" });
  }
  const phone = (
    <div className={s.device} ref={device}>
      <div aria-hidden="true" className={s.hardware}>
        <i />
        <i />
        <i />
      </div>
      <PhoneFrame
        initialRoute="start"
        handle={stack}
        onStart={home}
        onSearch={() => showApps(true)}
        accent={accent}
        mode={light ? "light" : "dark"}
        speed={speed}
        status={
          <div className={s.status}>
            <svg
              width="18"
              height="14"
              viewBox="0 0 18 14"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M0 10h3v4H0zm4-3h3v7H4zm4-3h3v10H8zm4-3h3v13h-3z" />
            </svg>
            <svg
              width="17"
              height="14"
              viewBox="0 0 18 15"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M0 4Q9 -3 18 4l-1.6 2Q9 .4 1.6 6zm3 4q6-5 12 0l-1.6 2Q9 6 4.6 10zm3 3.5q3-2.5 6 0l-3 3.4z" />
            </svg>
            <svg
              width="22"
              height="12"
              viewBox="0 0 22 12"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M0 0h20v4h2v4h-2v4H0zm1.5 1.5v9h17v-9zM3 3h12v6H3z"
              />
            </svg>
            <time>
              {clock?.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
              })}
            </time>
          </div>
        }
        renderStart={(_, presence) => (
          <LauncherSurface<App>
            presence={presence}
            homeRequest={homeRequest}
            page={page}
            onPageChange={setPage}
            apps={apps}
            pins={pins}
            options={options}
            onOptionsChange={setOptions}
            settingsId="settings"
            wallpaper={options.wallpaper ? <Scene variant={0} /> : undefined}
            onPinsChange={setPins}
            captionColor={artworkInk}
            renderArt={(app, where, state) =>
              art(app, where, clock, rows, state)
            }
            renderBack={(app) => {
              if (app.id === "weather")
                return {
                  motion: "turn",
                  back: <WeatherTile rows={rows} tomorrow />,
                };
              const preview = tilePreview(app.id, rows, pins.length);
              return preview
                ? {
                    motion: preview.motion,
                    delay:
                      Math.max(
                        0,
                        phoneApps.findIndex((item) => item.id === app.id),
                      ) * 570,
                    back:
                      app.id === "shopping" ? (
                        <span className={s.shoppingPreview}>
                          <span>{preview.text}</span>
                        </span>
                      ) : (
                        <strong className={s.preview}>{preview.text}</strong>
                      ),
                  }
                : null;
            }}
          />
        )}
        transitionFor={(from, to) => pageTransitions[launcherMotion(from, to)]}
        preset={launcherPreset}
        render={(route, nav) =>
          route === "settings" ? (
            <SettingsPage title="settings">
              <PhonePart className={s.group}>start+theme</PhonePart>
              <PhonePart>
                <ToggleSwitch
                  label="Light background"
                  checked={light}
                  onChange={(e) => setLight(e.target.checked)}
                />
              </PhonePart>
              <PhonePart>
                <ToggleSwitch
                  label="Reduce motion"
                  checked={speed === 0}
                  onChange={(e) => rate(e.target.checked ? 0 : 1)}
                />
              </PhonePart>
              <PhonePart>
                <AccentPicker value={accent} onValueChange={tint} />
              </PhonePart>
              <PhonePart className={s.group}>start screen</PhonePart>
              <PhonePart>
                <ToggleSwitch
                  label="Show more tiles"
                  checked={options.columns === 6}
                  onChange={(e) =>
                    setOptions({
                      ...options,
                      columns: e.target.checked ? 6 : 4,
                    })
                  }
                />
              </PhonePart>
              {startSwitches.map(([key, label]) => (
                <PhonePart key={key}>
                  <ToggleSwitch
                    label={label}
                    checked={options[key]}
                    onChange={(e) =>
                      setOptions({ ...options, [key]: e.target.checked })
                    }
                  />
                </PhonePart>
              ))}
              <PhonePart className={s.group}>layouts</PhonePart>
              <PhonePart className={s.layouts}>
                <Button onClick={() => setBackup({ pins, options })}>
                  Save Start layout
                </Button>
                {backup && (
                  <Button
                    onClick={() => {
                      setOptions(backup.options);
                      setPins(backup.pins);
                      home();
                    }}
                  >
                    Restore saved layout
                  </Button>
                )}
                <Button
                  onClick={() => {
                    setOptions(readStartOptions());
                    setPins(classicPins);
                    home();
                  }}
                >
                  Classic layout
                </Button>
                <Button
                  onClick={() => {
                    setOptions(readStartOptions());
                    setPins(starterPins);
                    home();
                  }}
                >
                  Restore sample layout
                </Button>
              </PhonePart>
            </SettingsPage>
          ) : (
            <Apps
              pinned={pins.map((p) => p.id)}
              locked={options.locked}
              pin={(id) => {
                if (!options.locked)
                  setPins((current) =>
                    editPins(current, { type: "pin", id }, apps),
                  );
                home();
              }}
              route={route}
              nav={nav}
              store={{
                day,
                selectDay,
                rows,
                save: (entry) => {
                  if (entry.id.startsWith("calendar/"))
                    selectDay(new Date(entry.when));
                  setRows((current) => saveRecord(current, entry));
                },
                remove: (id) =>
                  setRows((current) => current.filter((r) => r.id !== id)),
              }}
            />
          )
        }
      />
      {(warning || alarm) && (
        <button
          className={s.alert}
          onClick={() => {
            warn("");
            ring(undefined);
          }}
        >
          {warning || "Alarm · " + alarm?.title} · dismiss
        </button>
      )}
    </div>
  );
  if (preview)
    return (
      <div
        className={s.embedded}
        role="region"
        aria-label="Interactive launcher"
        inert={!ready}
      >
        <div className={s.previewControls}>
          <span className={s.prompt}>Tap a tile</span>
          <MotionRates label="Launcher motion" speed={speed} rate={rate} />
          <a
            href="/phone/launcher"
            aria-label="Open full launcher"
            title="Open full launcher"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              aria-hidden="true"
            >
              <path d="M4 13v7h7m-7 0 7-7m2-9h7v7m0-7-7 7" />
            </svg>
          </a>
        </div>
        {phone}
      </div>
    );
  return (
    <main id="main" className={s.stage}>
      <header className={s.mast}>
        <h1>
          <svg aria-hidden="true" width="20" height="25" viewBox="0 0 20 25">
            <path
              fillRule="evenodd"
              fill="#52b5ff"
              d="M0 0h20v17H6v8H0V0Zm6 6v5h8V6H6Z"
            />
          </svg>
          Pane UI <span>Launcher</span>
        </h1>
        {children && <nav aria-label="Resources">{children}</nav>}
      </header>
      <section className={s.intro} aria-label="Launcher controls">
        <div className={s.pivot}>
          <button
            aria-label="Show Start pane"
            aria-pressed={page === "start"}
            onClick={() => switchPane("start")}
          >
            start
          </button>
          <button
            aria-label="Show apps pane"
            aria-pressed={page === "apps"}
            onClick={() => switchPane("apps")}
          >
            apps
          </button>
        </div>
        <p>
          {page === "start" ? (
            <>
              Hold and drag a tile to rearrange it.
              <br />
              Swipe left to see all apps.
            </>
          ) : (
            <>
              Search or jump to a letter.
              <br />
              Hold an app to pin or find it on Start.
            </>
          )}
        </p>
        <div className={s.label}>
          Accent color <span>{accent}</span>
        </div>
        <div className={s.swatches}>
          {(expanded ? accentNames : palette).map((color) => (
            <button
              key={color}
              aria-label={"Use " + color}
              aria-pressed={accent === color}
              onClick={() => tint(color)}
              style={{
                background: phoneAccents[color],
                color: accentInk(phoneAccents[color]),
              }}
            >
              {accent === color && (
                <svg
                  width="21"
                  height="21"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  aria-hidden="true"
                >
                  <path d="m3 12 6 6L21 5" />
                </svg>
              )}
            </button>
          ))}
          <button
            aria-label={expanded ? "Fewer colors" : "More colors"}
            aria-expanded={expanded}
            onClick={() => expand(!expanded)}
          >
            {expanded ? "−" : "···"}
          </button>
        </div>
        <div className={s.line}>
          Theme
          <div>
            {["Dark", "Light"].map((mode, i) => (
              <button
                key={mode}
                aria-pressed={light === !!i}
                onClick={() => setLight(!!i)}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
        <div className={s.line}>
          Motion
          <MotionRates label="Launcher motion" speed={speed} rate={rate} />
        </div>
      </section>
      {phone}
    </main>
  );
}
