"use client";
import { useEffect, useId, useRef, useState } from "react";
import {
  useTileActivity,
  Button,
  Dialog,
  EmptyState,
  Field,
  IconButton,
  List,
  ListItem,
  MessageBanner,
  Slider,
  Split,
  Stack,
  Text,
  Theme,
  TileHub,
  type TileHubItem,
} from "@pane-ui/react";
import { Scene } from "./airwaves/Scene";
import {
  channels,
  mixes,
  radio,
  stations,
  storageKey,
  type Station,
  type Mix,
} from "./airwaves/radio";

const listening = [
  "listen listen listen listen",
  "listen listen listen listen",
  "coast coast forest forest",
  "coast coast forest forest",
];

const controls = [
  "favorites favorites previous next",
  "favorites favorites volume sleep",
];

const presets = [
  "train train orbit orbit",
  "train train orbit orbit",
  ...controls,
];

function Heart({ filled = false }: { filled?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48">
      <path
        d="M24 42 7 25C-5 11 12-1 24 12 36-1 53 11 41 25Z"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="3"
      />
    </svg>
  );
}

function Skip({ back = false }: { back?: boolean }) {
  return (
    <svg viewBox="0 0 48 48" fill="currentColor" aria-hidden="true">
      <path
        transform={back ? "rotate(180 24 24)" : undefined}
        d="M7 6v36l27-18zM35 6h6v36h-6z"
      />
    </svg>
  );
}

function Speaker({ volume }: { volume: number }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path fill="currentColor" d="M2 17h9L23 6v36L11 31H2z" />
      <g stroke="currentColor" strokeWidth="3.5" fill="none">
        {volume === 0 ? (
          <path d="M30 17l14 14m0-14L30 31" />
        ) : (
          <path d="M29 15q10 9 0 18" />
        )}
        {volume > 50 && <path d="M35 8q18 16 0 32" />}
      </g>
    </svg>
  );
}

function Signal({
  analyser,
  levels,
}: {
  analyser?: AnalyserNode;
  levels: number[];
}) {
  const bars = useRef<SVGGElement>(null);
  const { motionAllowed } = useTileActivity(bars);
  useEffect(() => {
    const group = bars.current;
    if (!group || !analyser || !motionAllowed) return;
    const source = analyser;
    const samples = new Float32Array(source.fftSize);
    const lines = Array.from(group.children);
    let frame = 0,
      previous = 0;
    function draw(now: number) {
      frame = requestAnimationFrame(draw);
      if (now - previous < 40) return;
      previous = now;
      source.getFloatTimeDomainData(samples);
      lines.forEach((bar, i) => {
        let peak = 0;
        for (let j = i * 15; j < (i + 1) * 15; j++)
          peak = Math.max(peak, Math.abs(samples[j]));
        bar.setAttribute(
          "transform",
          "translate(0 99) scale(1 " +
            Math.min(1.1, 0.035 + Math.sqrt(peak) * 3) +
            ") translate(0 -99)",
        );
      });
    }
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      lines.forEach((bar) => bar.removeAttribute("transform"));
    };
  }, [analyser, motionAllowed]);
  const id = useId();
  return (
    <svg viewBox="0 0 480 230" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={id} x2="1" y2="1">
          <stop stopColor="#e93f3c" />
          <stop offset="1" stopColor="#a60055" />
        </linearGradient>
      </defs>
      <path fill={`url(#${id})`} d="M0 0h480v230H0z" />
      <g ref={bars}>
        {Array.from({ length: 68 }, (_, i) => {
          const height =
            3 +
            Math.abs(Math.cos(i * 0.38) * Math.sin(i * 0.17)) *
              (30 + levels[Math.floor(i / 23)] * 1.3);
          return (
            <rect
              key={i}
              x={i * 7}
              y={99 - height / 2}
              width="3"
              height={height}
              fill="#fff"
              opacity=".28"
            />
          );
        })}
      </g>
      <circle
        cx="240"
        cy="99"
        r="44"
        fill="#ce1b48"
        stroke="#fff"
        strokeWidth="4"
      />
      <path
        fill="#fff"
        d={
          analyser
            ? "M224 79h11v40h-11zm21 0h11v40h-11z"
            : "M228 76l35 23-35 23z"
        }
      />
    </svg>
  );
}

function useStationRoute() {
  const [page, setPage] = useState<string | null>(null);
  useEffect(() => {
    function sync() {
      const id = location.hash.slice(1).split("/");
      setPage(
        id[0] === "airwaves" && [...channels, "favorites"].includes(id[1])
          ? id[1]
          : null,
      );
    }
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  function navigate(id: string | null) {
    if (!id && history.state?.airwaves) return history.back();
    if (id) history.pushState({ airwaves: true }, "", "#airwaves/" + id);
    else history.replaceState(null, "", location.pathname + location.search);
    setPage(id);
  }
  return { page, navigate };
}

export function AirwavesExample({ level = 2 }: { level?: 1 | 2 }) {
  const { page, navigate } = useStationRoute();
  const [settings, setSettings] = useState(() => mixes());
  const [temporary, setTemporary] = useState(false);
  const [tuned, setTuned] = useState<Station>("coast");
  const [analyser, setAnalyser] = useState<AnalyserNode>();
  const playing = !!analyser;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [timer, setTimer] = useState(false);
  const [volumeOpen, setVolumeOpen] = useState(false);
  const [volume, setVolume] = useState(100);
  const [deadline, setDeadline] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const live = useRef<ReturnType<typeof radio> | null>(null);
  const saved = channels.filter((id) => settings[id].saved);
  useEffect(() => {
    try {
      setSettings(mixes(localStorage.getItem(storageKey)));
    } catch {
      setTemporary(true);
    }
    return () => {
      live.current?.stop();
      live.current = null;
    };
  }, []);
  function edit(id: Station, changes: Partial<Mix>) {
    const next = { ...settings, [id]: { ...settings[id], ...changes } };
    setSettings(next);
    if (id === tuned && changes.levels) live.current?.adjust(changes.levels);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      setTemporary(true);
    }
  }
  function stop() {
    live.current?.stop();
    live.current = null;
    setBusy(false);
    setAnalyser(undefined);
  }
  useEffect(() => {
    if (!deadline) return;
    function tick() {
      const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(seconds);
      if (!seconds) {
        stop();
        setDeadline(0);
      }
    }
    tick();
    const interval = window.setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [deadline]);
  async function toggle(id: Station) {
    stop();
    if (tuned === id && (playing || busy)) return;
    setTuned(id);
    setError(false);
    setBusy(true);
    let context: AudioContext | undefined;
    let session: ReturnType<typeof radio> | undefined;
    try {
      context = new AudioContext();
      session = radio(context, id, volume);
      live.current = session;
      session.adjust(settings[id].levels);
      await session.start();
      if (live.current !== session) return;
      setAnalyser(session.analyser);
      setBusy(false);
    } catch {
      if (!session && context) void context.close();
      if (session && live.current !== session) return;
      stop();
      setError(true);
    }
  }
  function skip(step: -1 | 1) {
    const index =
      (channels.indexOf(tuned) + step + channels.length) % channels.length;
    const next = channels[index];
    if (playing || busy) void toggle(next);
    else setTuned(next);
  }
  function command(id: Station) {
    return tuned === id && busy
      ? "Cancel"
      : tuned === id && playing
        ? "Pause"
        : "Play";
  }
  function station(id: Station): TileHubItem {
    const { name, voices, levels } = stations[id];
    const mix = settings[id];
    return {
      id,
      label: name,
      treatment: "poster",
      "aria-label":
        name +
        (playing && tuned === id ? ", on air" : "") +
        (mix.saved ? ", favorite" : ""),
      artwork: <Scene station={id} />,
      badge: playing && tuned === id ? "on air" : undefined,
      detailActions: (
        <>
          <IconButton
            aria-pressed={mix.saved}
            label="Favorite"
            icon={<Heart filled={mix.saved} />}
            onClick={() => edit(id, { saved: !mix.saved })}
          />
          <Button variant="accent" onClick={() => toggle(id)}>
            {command(id)}
          </Button>
        </>
      ),
      detail: (
        <Split>
          <Scene station={id} />
          <Stack>
            {voices.map((voice, index) => (
              <Field
                key={voice}
                label={
                  <>
                    {voice}{" "}
                    <Text variant="caption" aria-hidden="true">
                      {mix.levels[index]}%
                    </Text>
                  </>
                }
              >
                <Slider
                  value={mix.levels[index]}
                  aria-valuetext={mix.levels[index] + "%"}
                  onChange={(event) => {
                    const values = mix.levels.slice();
                    values[index] = event.currentTarget.valueAsNumber;
                    edit(id, { levels: values });
                  }}
                />
              </Field>
            ))}
            <Button onClick={() => edit(id, { levels })}>Reset mix</Button>
          </Stack>
        </Split>
      ),
    };
  }
  const time =
    Math.floor(remaining / 60) + ":" + String(remaining % 60).padStart(2, "0");
  const name = stations[tuned].name;
  useEffect(() => {
    if (!page || timer) return;
    function dismiss(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented) navigate(null);
    }
    window.addEventListener("keydown", dismiss);
    return () => window.removeEventListener("keydown", dismiss);
  }, [page, timer, navigate]);
  return (
    <Theme
      mode="dark"
      accent="magenta"
      style={level === 1 ? { minHeight: "100dvh" } : undefined}
    >
      <TileHub
        heading="airwaves"
        context="AMBIENT RADIO"
        level={level}
        value={page}
        onValueChange={navigate}
        backLabel="Back to airwaves"
        stackAt="narrow"
        groups={[
          {
            rows: listening,
            rowsAt: {
              medium: [
                "listen listen listen listen",
                "listen listen listen listen",
                "coast coast coast coast",
                "coast coast coast coast",
                "forest forest forest forest",
                "forest forest forest forest",
              ],
              narrow: listening,
            },
            items: [
              {
                id: "listen",
                label: command(tuned) + " " + name,
                artwork: (
                  <Signal analyser={analyser} levels={settings[tuned].levels} />
                ),
                onClick: () => toggle(tuned),
              },
              station("coast"),
              station("forest"),
            ],
          },
          {
            rows: presets,
            rowsAt: {
              medium: [
                "train train train train",
                "train train train train",
                "orbit orbit orbit orbit",
                "orbit orbit orbit orbit",
                ...controls,
              ],
              narrow: presets,
            },
            items: [
              station("train"),
              station("orbit"),
              {
                id: "favorites",
                label: "favorites",
                "aria-label": "favorites, " + saved.length,
                badge: saved.length || undefined,
                treatment: "glyph",
                style: { background: "#632eac" },
                children: <Heart filled={!!saved.length} />,
                detail: saved.length ? (
                  <List>
                    {saved.map((id) => (
                      <ListItem
                        key={id}
                        title={stations[id].name}
                        leading={<Scene station={id} />}
                        description={stations[id].voices.join(" · ")}
                        action={{
                          type: "button",
                          props: {
                            "aria-label": command(id) + " " + stations[id].name,
                            onClick: () => toggle(id),
                          },
                        }}
                        meta={command(id)}
                      />
                    ))}
                  </List>
                ) : (
                  <EmptyState
                    title="no favorites yet"
                    description="Open a station and tap the heart to save it here."
                  />
                ),
              },
              ...([-1, 1] as const).map((step) => ({
                id: step < 0 ? "previous" : "next",
                label: step < 0 ? "Previous station" : "Next station",
                title: step < 0 ? "Previous station" : "Next station",
                iconOnly: true,
                treatment: "glyph" as const,
                style: { background: "#2551b4" },
                children: <Skip back={step < 0} />,
                onClick: () => skip(step),
              })),
              {
                id: "volume",
                label: "Volume",
                "aria-label": "Volume, " + volume + "%",
                title: "Volume",
                iconOnly: true,
                treatment: "glyph",
                style: { background: "#00766e" },
                children: <Speaker volume={volume} />,
                onClick: () => setVolumeOpen(true),
              },
              {
                id: "sleep",
                label: deadline ? "sleep timer · " + time : "sleep timer",
                title: "Sleep timer",
                iconOnly: true,
                treatment: "glyph",
                style: { background: "#006e91" },
                children: deadline ? (
                  <span>{time}</span>
                ) : (
                  <svg viewBox="0 0 48 48" aria-hidden="true">
                    <path
                      d="M26 4A20 20 0 1 0 44 28 17 17 0 0 1 26 4Z"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                    />
                    <path
                      d="M37 3l2 8 7 2-7 2-2 8-2-8-7-2 7-2Z"
                      fill="currentColor"
                    />
                  </svg>
                ),
                onClick: () => setTimer(true),
              },
            ],
          },
        ]}
      />
      {(error || temporary) && (
        <Stack inset width="app">
          {error && (
            <MessageBanner tone="error" announcement="assertive">
              Audio couldn’t start. Check your output device and try Play again.
            </MessageBanner>
          )}
          {temporary && (
            <MessageBanner>
              Favorites and levels will only last until you leave this page.
            </MessageBanner>
          )}
        </Stack>
      )}
      <Dialog open={volumeOpen} onOpenChange={setVolumeOpen} title="volume">
        <Stack>
          <Field label={"All stations · " + volume + "%"}>
            <Slider
              value={volume}
              aria-valuetext={volume + "%"}
              onChange={(event) => {
                const value = event.currentTarget.valueAsNumber;
                setVolume(value);
                live.current?.setVolume(value);
              }}
            />
          </Field>
          <Button onClick={() => setVolumeOpen(false)}>Done</Button>
        </Stack>
      </Dialog>
      <Dialog
        open={timer}
        onOpenChange={setTimer}
        title="sleep timer"
        description={
          deadline
            ? "Playback stops in " + time + "."
            : "Stop playback after a little while."
        }
      >
        <Stack>
          {[5, 15, 30, 60].map((minutes) => (
            <Button
              key={minutes}
              onClick={() => {
                setDeadline(Date.now() + minutes * 60000);
                setTimer(false);
              }}
            >
              {minutes} minutes
            </Button>
          ))}
          {!!deadline && (
            <Button
              onClick={() => {
                setDeadline(0);
                setTimer(false);
              }}
            >
              Turn off timer
            </Button>
          )}
          <Button variant="subtle" onClick={() => setTimer(false)}>
            Close
          </Button>
        </Stack>
      </Dialog>
    </Theme>
  );
}
