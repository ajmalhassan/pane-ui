"use client";
import { resumeAudio } from "./resumeAudio";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  PageHeader,
  Stack,
  BackButton,
  BoardButton,
  Button,
  Progress,
  Theme,
  Transition,
  ViewTransition,
} from "@pane-ui/react";
import s from "./Music.module.css";

interface Track {
  title: string;
  root: number;
  step: number;
  notes: readonly number[];
  bass: readonly number[];
}

const albums = [
  {
    id: "transit",
    title: "Transit",
    style: "Syncopated synth",
    tracks: [
      {
        title: "Across the river",
        root: 57,
        step: 0.35,
        notes: [0, 7, 12, 10, 5, -1, 7, 3, 0, 7, 14, 12, 10, 7, 3, -1],
        bass: [0, 5, 3, 7],
      },
      {
        title: "Inbound lights",
        root: 53,
        step: 0.38,
        notes: [7, 12, -1, 7, 10, 12, 14, -1, 5, 10, 12, 17, 14, 10, 7, 5],
        bass: [0, 3, 5, 3],
      },
    ],
  },
  {
    id: "daybreak",
    title: "Daybreak",
    style: "Soft arpeggios",
    tracks: [
      {
        title: "Window open",
        root: 60,
        step: 0.47,
        notes: [0, 4, 7, 12, 14, -1, 11, 7, 9, 4, 7, 16, 12, 9, 7, -1],
        bass: [0, 7, 9, 5],
      },
      {
        title: "Quiet hours",
        root: 62,
        step: 0.5,
        notes: [2, -1, 7, 11, 14, 11, 9, -1, 4, 7, 11, 16, 14, -1, 11, 7],
        bass: [0, 7, 4, 9],
      },
    ],
  },
  {
    id: "groundwork",
    title: "Groundwork",
    style: "Bass and plucks",
    tracks: [
      {
        title: "Dry soil",
        root: 55,
        step: 0.4,
        notes: [0, -1, 3, 7, -1, 10, 7, 3, 5, -1, 7, 10, 12, 10, 5, -1],
        bass: [0, 3, 5, 10],
      },
      {
        title: "Under the canopy",
        root: 52,
        step: 0.42,
        notes: [12, 10, -1, 7, 3, 0, 3, 7, 10, 15, 12, -1, 7, 5, 3, 0],
        bass: [0, 5, 3, 7],
      },
    ],
  },
] as const;

type Album = (typeof albums)[number];
type Phase = "ready" | "starting" | "playing" | "paused" | "finished";
type Playback = {
  context: AudioContext;
  startedAt: number;
  offset: number;
  timer?: number;
  source?: AudioBufferSourceNode;
};

function Artwork({ album }: { album: Album["id"] }) {
  return (
    <svg
      className={s.art}
      data-album={album}
      viewBox="0 0 240 240"
      aria-hidden="true"
    >
      {album === "transit" && (
        <>
          <path
            d="M14 14h212v212H14Z"
            fill="none"
            stroke="#6f8f88"
            strokeWidth="1"
          />
          <path
            d="M20 179h47l46-46h107M20 157h38l46-46h116M20 135h29l46-46h125M20 113h20l46-46h134M20 91h11l46-46h143"
            fill="none"
            stroke="#92dfbf"
            strokeWidth="7"
          />
          <circle
            cx="163"
            cy="111"
            r="16"
            fill="#0c3d38"
            stroke="#facb7c"
            strokeWidth="6"
          />
          <path
            d="M179 111h41m-102 68h102m-102 13h76m-76 13h43"
            stroke="#facb7c"
            strokeWidth="3"
          />
        </>
      )}
      {album === "daybreak" && (
        <>
          <circle cx="120" cy="112" r="72" fill="#fcbe7b" />
          <path d="M25 119h190v121H25Z" fill="#4c203c" />
          <path
            d="M26 119h188M39 131h162M50 143h140M61 155h118M75 167h90M95 179h50"
            stroke="#fcbe7b"
            strokeWidth="5"
          />
          <path
            d="M120 24v-9m67 31 8-8m-142 8-8-8M18 91h17m170 0h17"
            stroke="#fcbe7b"
            strokeWidth="2"
          />
          <path d="M39 198h162m-145 12h128" stroke="#d98171" strokeWidth="1" />
        </>
      )}
      {album === "groundwork" && (
        <>
          <path d="M16 16h208v208H16Z" stroke="#beb789" fill="none" />
          <path
            d="m26 110 95-61 93 61-93 62Zm0 28 95-61 93 61-93 62Zm0-56 95-61 93 61-93 62Z"
            fill="none"
            stroke="#ffe99d"
            strokeWidth="3"
          />
          <path
            d="m26 138 95 62v21l-95-62Zm95 62 93-62v21l-93 62Z"
            fill="#d48e44"
          />
          <path d="m121 36 71 46-71 47-71-47Z" fill="#ece0a0" />
          <path
            d="m121 48 51 34-51 34-51-34Zm0 13 32 21-32 21-32-21Z"
            stroke="#57492e"
            fill="none"
            strokeWidth="2"
          />
        </>
      )}
    </svg>
  );
}

const phraseRepeats = 2;
const tau = 2 * Math.PI;

function duration(track: Track) {
  return track.step * track.notes.length * phraseRepeats;
}

function frequency(note: number) {
  return 440 * 2 ** ((note - 69) / 12);
}

// Render the lead, bass and short echo into a single reusable playback buffer.
function synthesize(context: AudioContext, track: Track) {
  const rate = context.sampleRate;
  const buffer = context.createBuffer(
    1,
    Math.ceil(duration(track) * rate),
    rate,
  );
  const samples = buffer.getChannelData(0);
  const steps = track.notes.length * phraseRepeats;
  const beat = track.step * 4;

  for (let step = 0; step < steps; step++) {
    const note = track.notes[step % track.notes.length];
    const lead = frequency(track.root + note);
    const bass = frequency(
      track.root - 12 + track.bass[Math.floor(step / 4) % track.bass.length],
    );
    const start = Math.floor(step * track.step * rate);
    const length = Math.min(
      Math.floor(track.step * rate),
      samples.length - start,
    );
    const echo = Math.round(track.step * 1.5 * rate);

    for (let sample = 0; sample < length; sample++) {
      const time = sample / rate;
      const phase = tau * lead * time;
      const envelope = Math.min(time / 0.018, (track.step - time) / 0.05, 1);
      const voice =
        note < 0
          ? 0
          : (Math.sin(phase) + 0.22 * Math.sin(2 * phase)) *
            envelope *
            Math.exp(-5 * time) *
            0.17;
      const bassTime = (step % 4) * track.step + time;
      const bassEnvelope = Math.min(
        bassTime / 0.02,
        (beat - bassTime) / 0.1,
        1,
      );
      const low =
        Math.sin(tau * bass * bassTime) *
        bassEnvelope *
        Math.exp(-1.8 * bassTime) *
        0.14;
      samples[start + sample] += voice + low;
      if (start + sample + echo < samples.length)
        samples[start + sample + echo] += voice * 0.22;
    }
  }

  const fadeLength = Math.min(samples.length, Math.round(rate * 0.09));
  for (let i = 0; i < fadeLength; i++)
    samples[samples.length - 1 - i] *= i / fadeLength;
  return buffer;
}

function dispose(session: Playback) {
  window.clearInterval(session.timer);
  if (session.source) {
    session.source.onended = null;
    session.source.disconnect();
  }
  void session.context.close().catch(() => {});
}

function stamp(seconds: number, round = Math.floor) {
  return "0:" + String(round(seconds)).padStart(2, "0");
}

export function MusicExample() {
  const [album, setAlbum] = useState<Album>(albums[0]);
  const [detailOpen, setDetailOpen] = useState(false);
  const [trackIndex, setTrackIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState("");
  const current = useRef<Playback | null>(null);
  const buffer = useRef<{ track: Track; audio: AudioBuffer } | null>(null);
  const albumOrigin = useRef<HTMLButtonElement | null>(null);
  const [direction, setDirection] = useState<"forward" | "backward">("forward");
  const headings = useRef(new Map<Album["id"], HTMLHeadingElement>());
  useEffect(() => {
    if (detailOpen) headings.current.get(album.id)?.focus();
  }, [album, detailOpen]);
  const detailId = useId();
  const track = album.tracks[trackIndex];
  const total = duration(track);

  const release = useCallback(() => {
    const session = current.current;
    current.current = null;
    if (session) dispose(session);
    return session;
  }, []);

  const pause = useCallback(() => {
    const session = current.current;
    if (!session) return;
    if (session.source) {
      setElapsed(
        Math.min(
          session.source.buffer?.duration ?? Infinity,
          session.offset +
            Math.max(0, session.context.currentTime - session.startedAt),
        ),
      );
    }
    release();
    setPhase("paused");
  }, [release]);

  useEffect(() => {
    function handleVisibility() {
      if (document.hidden) pause();
    }
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      release();
      buffer.current = null;
    };
  }, [pause, release]);

  function reset() {
    release();
    setElapsed(0);
    setError("");
    setPhase("ready");
  }

  function closeAlbum() {
    reset();
    setDetailOpen(false);
    albumOrigin.current?.focus();
  }

  async function play() {
    if (current.current) {
      pause();
      return;
    }
    setError("");
    if (!window.AudioContext) {
      setError("Audio previews are unavailable in this browser.");
      return;
    }

    let session: Playback | undefined;
    try {
      const context = new AudioContext();
      const offset = elapsed >= total ? 0 : elapsed;
      session = { context, offset, startedAt: 0 };
      current.current = session;
      setPhase("starting");
      // Resume under the Play gesture before doing any synthesis.
      await resumeAudio(context);
      if (current.current !== session) return;
      if (buffer.current?.track !== track)
        buffer.current = { track, audio: synthesize(context, track) };
      const source = context.createBufferSource();
      session.source = source;
      source.buffer = buffer.current.audio;
      source.connect(context.destination);
      source.onended = () => {
        if (current.current?.source !== source) return;
        release();
        setElapsed(total);
        setPhase("finished");
      };
      const startedAt = context.currentTime;
      session.startedAt = startedAt;
      source.start(startedAt, offset);
      session.timer = window.setInterval(() => {
        setElapsed(
          Math.min(
            total,
            offset + Math.max(0, context.currentTime - startedAt),
          ),
        );
      }, 160);
      setElapsed(offset);
      setPhase("playing");
    } catch {
      if (session && current.current !== session) return;
      release();
      setPhase(elapsed > 0 ? "paused" : "ready");
      setError("Playback couldn’t start. Try playback again.");
    }
  }

  return (
    <Theme className={s.frame} mode="dark" accent="green">
      <Stack inset gap="normal" className={s.collection}>
        <PageHeader
          level={2}
          context="Listening room"
          heading="nearfield"
          size="hero"
          className={s.intro}
          description="Six original synth previews across three records."
        />
        <div role="group" aria-label="Records" className={s.sleeves}>
          {albums.map((entry) => (
            <BoardButton
              key={entry.id}
              className={s.sleeve}
              bodyClassName={s.sleeveBody}
              labelClassName={s.sleeveLabel}
              label={entry.title}
              aria-expanded={detailOpen && entry.id === album.id}
              aria-controls={detailId}
              onClick={(event) => {
                albumOrigin.current = event.currentTarget;
                if (detailOpen && entry.id === album.id) {
                  closeAlbum();
                  return;
                }
                reset();
                setDirection(
                  albums.indexOf(entry) < albums.indexOf(album)
                    ? "backward"
                    : "forward",
                );
                setAlbum(entry);
                setTrackIndex(0);
                setDetailOpen(true);
              }}
            >
              <Artwork album={entry.id} />
            </BoardButton>
          ))}
        </div>
        <Transition
          show={detailOpen}
          preset="slide"
          direction={detailOpen ? "forward" : "backward"}
          id={detailId}
        >
          <ViewTransition viewKey={album.id} direction={direction}>
            <section className={s.detail} aria-label={album.title + " album"}>
              <header className={s.detailHeader}>
                <BackButton label="Back to records" onClick={closeAlbum} />
                <div>
                  <p className={s.kicker}>{album.style}</p>
                  <h3
                    ref={(node) => {
                      if (node) headings.current.set(album.id, node);
                      else headings.current.delete(album.id);
                    }}
                    tabIndex={-1}
                  >
                    {album.title}
                  </h3>
                </div>
              </header>
              <div className={s.player}>
                <ul
                  role="list"
                  className={s.tracks}
                  aria-label="Select a track"
                >
                  {album.tracks.map((entry, index) => (
                    <li key={entry.title}>
                      <Button
                        variant="subtle"
                        aria-pressed={trackIndex === index}
                        onClick={() => {
                          if (trackIndex === index) return;
                          reset();
                          setTrackIndex(index);
                        }}
                      >
                        <span className={s.trackTitle}>{entry.title}</span>
                        <span className={s.time}>
                          {stamp(duration(entry), Math.ceil)}
                        </span>
                      </Button>
                    </li>
                  ))}
                </ul>
                <div className={s.transport}>
                  <div className={s.commands}>
                    <Button
                      variant="accent"
                      loading={phase === "starting"}
                      onClick={() => void play()}
                    >
                      {phase === "playing"
                        ? "Pause"
                        : phase === "paused"
                          ? "Resume"
                          : "Play"}
                    </Button>
                    <Button onClick={reset} disabled={phase === "ready"}>
                      Stop
                    </Button>
                  </div>
                  <Progress
                    label="Track progress"
                    aria-valuetext={
                      stamp(
                        elapsed,
                        phase === "finished" ? Math.ceil : Math.floor,
                      ) +
                      " of " +
                      stamp(total, Math.ceil)
                    }
                    value={elapsed}
                    max={total}
                  />
                  <p role="status" className={s.status}>
                    {phase === "starting"
                      ? "Preparing"
                      : phase === "playing"
                        ? "Playing"
                        : phase === "paused"
                          ? "Paused"
                          : phase === "finished"
                            ? "Finished"
                            : "Selected"}{" "}
                    <span>{track.title}</span>
                  </p>
                  {error && (
                    <p role="alert" className={s.error}>
                      {error}
                    </p>
                  )}
                </div>
              </div>
            </section>
          </ViewTransition>
        </Transition>
      </Stack>
    </Theme>
  );
}
