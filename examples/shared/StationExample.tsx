"use client";

import { useEffect, useRef, useState } from "react";
import {
  Button,
  EmptyState,
  Field,
  PageHeader,
  Pivot,
  PivotList,
  PivotPanel,
  PivotTrigger,
  Select,
  Stack,
  Text,
  Theme,
} from "@pane-ui/react";

import styles from "./Station.module.css";

const timetable = [
  ["Port Azure", "08:18", "Westhaven", 4, "Express"],
  ["Port Azure", "08:24", "North Pier", 1, "Local"],
  ["Port Azure", "08:37", "Beacon Hill", 2, "Local"],
  ["Port Azure", "08:45", "Airport", 3, "Express"],
  ["Port Azure", "09:02", "Westhaven", 4, "Local"],
  ["Westhaven", "08:21", "Port Azure", 2, "Express"],
  ["Westhaven", "08:27", "Airport", 1, "Local"],
  ["Westhaven", "08:38", "North Pier", 3, "Local"],
  ["Westhaven", "08:54", "Beacon Hill", 2, "Express"],
  ["Westhaven", "09:12", "Port Azure", 2, "Local"],
  ["North Pier", "08:15", "Beacon Hill", 1, "Local"],
  ["North Pier", "08:28", "Westhaven", 2, "Express"],
  ["North Pier", "08:36", "Port Azure", 1, "Local"],
  ["North Pier", "08:52", "Airport", 2, "Express"],
  ["North Pier", "09:04", "Port Azure", 1, "Express"],
] as const;

const stations = [...new Set(timetable.map(([from]) => from))];
const trains = timetable.map(([from, time, to, platform, service]) => ({
  id: [from, time, to].join("/"),
  from,
  time,
  to,
  platform,
  service,
}));
type Train = (typeof trains)[number];
const storageKey = "pane-example.coast-rail.saved.v1";

export function Coast() {
  return (
    <svg
      className={styles.coast}
      aria-hidden="true"
      viewBox="0 0 400 240"
      preserveAspectRatio="xMidYMid slice"
    >
      <path fill="#62bcff" d="M0 0h400v240H0z" />
      <circle cx="284" cy="84" r="53" fill="#fff3c2" />
      <path
        fill="#2992dd"
        d="m0 34 81 34 54 51 77 11 40 18H0zM400 68l-49 40-30 2-44 35h123z"
      />
      <path
        fill="#175baa"
        d="M0 58l58 27 38 39 73 18H0zM400 96l-38 33-52 14h90z"
      />
      <path fill="#a5e3ff" d="M0 142h400v98H0z" />
      <path fill="#fff4ce" d="M240 146h84l-51 6 35 4-62 4 29-6z" />
      <path
        fill="#227dc5"
        d="M0 154h123l-78 5 32 6h97l-28 5 108 5H0zM400 149l-60 7 60 3z"
      />
      <path
        fill="#072646"
        d="M0 192h400v11H0zM28 203h19v37H28zM150 203h19v37h-19zM272 203h19v37h-19zM394 203h6v37h-6z"
      />
      <g transform="translate(0 -2)">
        <path fill="#082f55" d="M0 181h322v13H0z" />
        <path fill="#f0fbff" d="M0 138h260q25 0 48 18l31 24q7 7-6 9H0z" />
        <path fill="#0b3960" d="M0 147h252v17H0zM267 147h27l22 17h-27z" />
        <path
          stroke="#f0fbff"
          strokeWidth="4"
          strokeDasharray="4 23"
          d="M0 155h252"
        />
        <path fill="#0364c9" d="M0 171h278l57 12H0z" />
        <path stroke="#0b3960" strokeWidth="4" d="M108 138v51M230 138v51" />
      </g>
      <path
        stroke="#072646"
        strokeWidth="3"
        fill="none"
        d="M56 192V71h32m-32 26 23-23M0 94q113 27 231 11t169-12"
      />
      <path
        fill="#072646"
        d="M0 205l81 16 31 19H0zM400 182l-65 33-51 25h116z"
      />
    </svg>
  );
}

export function StationExample() {
  const [station, setStation] = useState<string>(stations[0] ?? "");
  const [view, setView] = useState("next");
  const [saved, setSaved] = useState<string[]>([]);
  const [temporary, setTemporary] = useState(false);
  const savedTab = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    try {
      const data: unknown = JSON.parse(
        localStorage.getItem(storageKey) ?? "[]",
      );
      if (Array.isArray(data)) {
        setSaved(
          trains
            .filter((train) => data.includes(train.id))
            .map((train) => train.id),
        );
      }
    } catch {
      setTemporary(true);
    }
  }, []);

  const [first, ...later] = trains.filter((train) => train.from === station);
  const bookmarks = trains
    .filter((train) => saved.includes(train.id))
    .sort((a, b) => a.time.localeCompare(b.time));

  function saveButton(train: Train) {
    const pinned = saved.includes(train.id);
    return (
      <Button
        type="button"
        variant={pinned ? "accent" : "outlined"}
        aria-label={`Save ${train.time} from ${train.from} to ${train.to}`}
        aria-pressed={pinned}
        onClick={() => {
          const next = pinned
            ? saved.filter((id) => id !== train.id)
            : [...saved, train.id];
          if (view === "saved") savedTab.current?.focus();
          setSaved(next);
          try {
            localStorage.setItem(storageKey, JSON.stringify(next));
            setTemporary(false);
          } catch {
            setTemporary(true);
          }
        }}
      >
        {pinned ? "Saved" : "Save"}
      </Button>
    );
  }

  function schedule(entries: Train[], withOrigin = false) {
    return (
      <ol
        className={styles.schedule}
        role="list"
        aria-label={withOrigin ? "Saved departures" : "Later departures"}
      >
        {entries.map((train) => (
          <li className={styles.row} key={train.id}>
            <time dateTime={train.time}>
              <Text variant="lead">{train.time}</Text>
            </time>
            <Stack gap="tight">
              <Text>{train.to}</Text>
              <Text variant="caption">
                {withOrigin && `From ${train.from} · `}
                {train.service} · Platform {train.platform}
              </Text>
            </Stack>
            {saveButton(train)}
          </li>
        ))}
      </ol>
    );
  }

  return (
    <Theme mode="dark" accent="blue" className={styles.screen}>
      <Stack inset width="app" gap="loose">
        <PageHeader
          heading="coast rail"
          level={2}
          context="08:12 · Sample timetable"
          actions={
            <Field label="From">
              <Select
                value={station}
                onChange={(event) => {
                  setStation(event.currentTarget.value);
                  setView("next");
                }}
              >
                {stations.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </Select>
            </Field>
          }
        />
        <Pivot value={view} onValueChange={setView}>
          <PivotList aria-label="Departures">
            <PivotTrigger value="next">next</PivotTrigger>
            <PivotTrigger value="saved" ref={savedTab}>
              saved ({saved.length})
            </PivotTrigger>
          </PivotList>
          <PivotPanel value="next">
            {first && (
              <div className={styles.feature}>
                <Stack className={styles.details} gap="normal">
                  <Stack gap="tight">
                    <Text variant="caption">Next from {station}</Text>
                    <time dateTime={first.time}>
                      <Text variant="metric">{first.time}</Text>
                    </time>
                    <h3 className={styles.heading}>
                      <Text variant="title">{first.to}</Text>
                    </h3>
                    <Text>
                      {first.service} · Platform {first.platform}
                    </Text>
                  </Stack>
                  <div>{saveButton(first)}</div>
                </Stack>
                <Coast />
              </div>
            )}
            {schedule(later)}
          </PivotPanel>
          <PivotPanel value="saved">
            {bookmarks.length ? (
              schedule(bookmarks, true)
            ) : (
              <EmptyState
                headingLevel={3}
                title="No saved departures"
                description="Choose Save beside a train to keep it here."
              />
            )}
          </PivotPanel>
        </Pivot>
        {temporary && (
          <Text role="status" variant="caption">
            Saved trains are available until you close or refresh this page.
          </Text>
        )}
      </Stack>
    </Theme>
  );
}
