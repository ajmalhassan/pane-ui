"use client";
import { useEffect, useRef, useState } from "react";
import {
  PageHeader,
  BoardButton,
  Button,
  Field,
  Progress,
  Reflow,
  Text,
  TextField,
  Theme,
  TileBoard,
} from "@pane-ui/react";
import s from "./Focus.module.css";

const presets = [
  { minutes: 25, label: "Deep work" },
  { minutes: 5, label: "Short break" },
  { minutes: 1, label: "One minute" },
];
function time(seconds: number) {
  return [Math.floor(seconds / 60), seconds % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
export function FocusExample() {
  const [preset, setPreset] = useState(presets[0]);
  const total = preset.minutes * 60;
  const [task, setTask] = useState("");
  const [left, setLeft] = useState(total);
  const [running, setRunning] = useState(false);
  const [sessions, setSessions] = useState<string[]>([]);
  const deadline = useRef(0);
  const [remaining, setRemaining] = useState(total * 1000);

  // Measure elapsed time rather than counting ticks. Background tabs throttle timers.
  useEffect(() => {
    if (!running) return;
    function update() {
      const ms = Math.max(0, deadline.current - Date.now());
      setLeft(Math.ceil(ms / 1000));
      if (!ms && deadline.current) {
        deadline.current = 0;
        setRunning(false);
        setSessions((old) => [
          `${task.trim() || preset.label} · ${preset.minutes} min`,
          ...old,
        ]);
      }
    }
    const interval = window.setInterval(update, 250);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", update);
    };
  }, [running, preset, task]);
  function reset(next = preset) {
    setRunning(false);
    setPreset(next);
    setLeft(next.minutes * 60);
    setRemaining(next.minutes * 60000);
  }
  function toggle() {
    if (running) {
      const ms = Math.max(0, deadline.current - Date.now());
      if (!ms) return;
      setRemaining(ms);
      setLeft(Math.ceil(ms / 1000));
    } else {
      if (!left) reset();
      deadline.current = Date.now() + (left ? remaining : total * 1000);
    }
    setRunning(!running);
  }
  const status = running
    ? "In progress"
    : left === 0
      ? "Session complete"
      : left === total && remaining === total * 1000
        ? "Ready"
        : "Paused";
  return (
    <Theme className={s.studio}>
      <div className={s.timer}>
        <PageHeader
          level={2}
          context={<span role="status">{status}</span>}
          heading={task.trim() || preset.label}
          size="compact"
        />
        <Text
          as="div"
          variant="metric"
          role="timer"
          aria-label="Time remaining"
          className={s.clock}
        >
          {time(left)}
        </Text>
        <Progress label="Elapsed seconds" max={total} value={total - left} />
        <div className={s.commands}>
          <Button variant="accent" onClick={toggle}>
            {running
              ? "Pause"
              : status === "Paused"
                ? "Resume"
                : left
                  ? "Start timer"
                  : "Start again"}
          </Button>
          <Button onClick={() => reset()}>Reset</Button>
        </div>
      </div>
      <div className={s.plan}>
        <Field
          label="What’s on your mind?"
          description="Optional. Pause to rename your session."
        >
          <TextField
            maxLength={64}
            placeholder="Finish a sketch"
            value={task}
            readOnly={running}
            onChange={(e) => setTask(e.target.value)}
          />
        </Field>
        <TileBoard
          linearize
          aria-label="Session length"
          role="group"
          groups={[
            {
              rows: ["p25 p25 p5 p1"],
              rowsAt: { narrow: ["p25 p5 p1"] },
              items: presets.map((item) => ({
                id: "p" + item.minutes,
                content: (
                  <BoardButton
                    label={item.label}
                    aria-label={
                      item.label +
                      ", " +
                      item.minutes +
                      (item.minutes === 1 ? " minute" : " minutes")
                    }
                    aria-pressed={item === preset}
                    className={s.choice}
                    bodyClassName={s.number}
                    labelClassName={s.label}
                    disabled={running}
                    onClick={() => reset(item)}
                  >
                    <span>{item.minutes}</span>
                  </BoardButton>
                ),
              })),
            },
          ]}
        />
        <h3>
          <Text variant="title">Completed here · {sessions.length}</Text>
        </h3>
        <Reflow>
          {sessions.length ? (
            <ol>
              {sessions.map((item, i) => (
                <li key={sessions.length - i} data-reflow={sessions.length - i}>
                  {item}
                </li>
              ))}
            </ol>
          ) : (
            <p>Finish a timer to add your first session.</p>
          )}
        </Reflow>
      </div>
    </Theme>
  );
}
