"use client";
import { resumeAudio } from "./resumeAudio";
import { useEffect, useId, useRef, useState } from "react";
import {
  PageHeader,
  BoardButton,
  Button,
  Field,
  Slider,
  Stack,
  Text,
  Theme,
  TileBoard,
} from "@pane-ui/react";
import s from "./Beat.module.css";

const voices = ["Kick", "Clap", "Hat", "Bass"];
const grooves = {
  Metro: ["10001000", "00100010", "01010101", "10010100"],
  Shuffle: ["10010010", "00100100", "10111011", "10100001"],
  Drift: ["10000100", "00001000", "10010010", "10001001"],
};
const steps = Array.from({ length: 8 }, (_, i) => i);
const rows = voices.map((_, v) =>
  steps.map((i) => `pad${v * 8 + i}`).join(" "),
);

// Synthesize a short percussion voice. Each note gets its own decay envelope.
function hit(ctx: AudioContext, voice: number, at: number, step: number) {
  const envelope = ctx.createGain();
  const length = [0.19, 0.11, 0.055, 0.24][voice];
  envelope.gain.setValueAtTime([0.36, 0.11, 0.045, 0.12][voice], at);
  envelope.gain.exponentialRampToValueAtTime(0.0001, at + length);
  envelope.connect(ctx.destination);
  if (voice === 0 || voice === 3) {
    const tone = ctx.createOscillator();
    tone.type = voice === 0 ? "sine" : "triangle";
    tone.frequency.setValueAtTime(
      voice === 0
        ? 145
        : [110, 110, 146.83, 164.81, 82.41, 82.41, 98, 146.83][step],
      at,
    );
    if (voice === 0) tone.frequency.exponentialRampToValueAtTime(44, at + 0.1);
    tone.connect(envelope);
    tone.start(at);
    tone.stop(at + length);
  } else {
    const noise = ctx.createBufferSource();
    const buffer = ctx.createBuffer(
      1,
      Math.ceil(ctx.sampleRate * length),
      ctx.sampleRate,
    );
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = voice === 1 ? "bandpass" : "highpass";
    filter.frequency.value = voice === 1 ? 1500 : 6500;
    noise.connect(filter).connect(envelope);
    noise.start(at);
  }
}

export function BeatExample() {
  const [pattern, setPattern] = useState(grooves.Metro);
  const [tempo, setTempo] = useState(112);
  const [playing, setPlaying] = useState(false);
  const [playhead, setPlayhead] = useState(-1);
  const [error, setError] = useState("");
  const audio = useRef<AudioContext | null>(null);
  const live = useRef({ pattern, tempo });
  const hint = useId();
  const [share, setShare] = useState("");
  useEffect(() => {
    const read = () => {
      const encoded = new URLSearchParams(location.search).get("beat") ?? "";
      const [rate, ...bars] = encoded.split("-");
      if (
        !/^\d{2,3}$/.test(rate) ||
        +rate < 70 ||
        +rate > 160 ||
        bars.length !== voices.length ||
        !bars.every((row) => /^[01]{8}$/.test(row))
      )
        return;
      setTempo(+rate);
      setPattern(bars);
    };
    read();
  }, []);
  async function shareBeat() {
    const url = new URL(location.href);
    url.searchParams.set("beat", [tempo, ...pattern].join("-"));
    try {
      await navigator.clipboard.writeText(url.href);
      setShare("Loop link copied");
    } catch {
      setShare(url.href);
    }
  }
  useEffect(() => setShare(""), [pattern, tempo]);
  useEffect(() => {
    live.current = { pattern, tempo };
  }, [pattern, tempo]);

  function stop() {
    const ctx = audio.current;
    audio.current = null;
    if (ctx) void ctx.close().catch(() => {});
    setPlaying(false);
    setPlayhead(-1);
  }
  async function play() {
    if (audio.current) {
      stop();
      return;
    }
    setError("");
    let ctx: AudioContext | undefined;
    try {
      ctx = new AudioContext();
      audio.current = ctx;
      await resumeAudio(ctx);
      if (audio.current !== ctx) return;
      if (document.hidden) stop();
      else setPlaying(true);
    } catch {
      if (ctx && audio.current !== ctx) return;
      stop();
      setError(
        "Audio couldn’t start. Enable sound in your browser and try again.",
      );
    }
  }
  useEffect(
    () => () => {
      if (audio.current) void audio.current.close().catch(() => {});
      audio.current = null;
    },
    [],
  );
  useEffect(() => {
    const ctx = audio.current;
    if (!ctx || !playing) return;
    let step = 0,
      next = ctx.currentTime + 0.025;
    let display = 0;
    // Schedule on the audio clock so React renders cannot stretch the beat.
    function tick() {
      if (!ctx || ctx.state !== "running") return;
      if (next < ctx.currentTime) next = ctx.currentTime;
      if (next > ctx.currentTime + 0.075) return;
      const index = step;
      live.current.pattern.forEach((row, v) => {
        if (row[index] === "1") hit(ctx, v, next, index);
      });
      display = window.setTimeout(
        () => setPlayhead(index),
        (next - ctx.currentTime) * 1000,
      );
      step = (step + 1) % 8;
      next += 30 / live.current.tempo;
    }
    const visibility = () => {
      if (document.hidden) stop();
    };
    document.addEventListener("visibilitychange", visibility);
    tick();
    const timer = window.setInterval(tick, 20);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(display);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [playing]);

  const items = voices.flatMap((voice, v) =>
    steps.map((i) => {
      const index = v * 8 + i;
      const on = pattern[v][i] === "1";
      return {
        id: "pad" + index,
        content: (
          <BoardButton
            label={`${voice} step ${i + 1}`}
            title={`${voice} step ${i + 1}`}
            iconOnly
            aria-pressed={on}
            className={s.pad}
            data-voice={v}
            data-playing={playhead === i}
            onClick={() =>
              setPattern((old) =>
                old.map((row, r) =>
                  r === v
                    ? row.slice(0, i) +
                      (row[i] === "1" ? "0" : "1") +
                      row.slice(i + 1)
                    : row,
                ),
              )
            }
          >
            <span className={s.dot} />
          </BoardButton>
        ),
      };
    }),
  );

  return (
    <Theme className={s.machine}>
      <Stack inset width="app" className={s.surface}>
        <PageHeader
          level={2}
          context="8 steps · 4 voices"
          heading="pocket beats"
          actions={
            <Button variant="accent" onClick={play}>
              {playing ? "Stop loop" : "Play loop"}
            </Button>
          }
        />
        <div className={s.voices}>
          {voices.map((voice, i) => (
            <span key={voice} data-voice={i}>
              {voice}
            </span>
          ))}
        </div>
        <TileBoard
          navigation="spatial"
          role="group"
          aria-label="Drum pattern"
          aria-describedby={hint}
          groups={[{ rows, items }]}
        />
        <div className={s.beats} aria-hidden="true">
          {steps.map((i) => (
            <span key={i} data-playing={playhead === i}>
              {i + 1}
            </span>
          ))}
        </div>
        <div className={s.controls}>
          <Field label="Tempo" description={tempo + " BPM"}>
            <Slider
              aria-valuetext={tempo + " beats per minute"}
              min={70}
              max={160}
              value={tempo}
              onChange={(e) => setTempo(Number(e.target.value))}
            />
          </Field>
          <div className={s.presets}>
            {Object.entries(grooves).map(([name, value]) => (
              <Button
                key={name}
                aria-pressed={pattern.join() === value.join()}
                onClick={() => setPattern(value)}
              >
                {name}
              </Button>
            ))}
            <Button
              variant="subtle"
              onClick={() => setPattern(voices.map(() => "00000000"))}
            >
              Clear
            </Button>
          </div>
        </div>
        <Text as="p" variant="caption" id={hint}>
          Each row plays one sound. Toggle a pad to edit the loop, or move with
          the arrow keys and press Space. Leaving this tab stops playback.
        </Text>
        <div className={s.share}>
          <Button onClick={shareBeat}>Copy loop link</Button>
          <Text role="status" variant="caption">
            {share &&
              (share.startsWith("http") ? (
                <a href={share} style={{ overflowWrap: "anywhere" }}>
                  Open or copy this loop link
                </a>
              ) : (
                share
              ))}
          </Text>
        </div>
        {error && (
          <Text as="p" role="alert">
            {error}
          </Text>
        )}
      </Stack>
    </Theme>
  );
}
