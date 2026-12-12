"use client";

import { useEffect, useId, useReducer, useRef, useState } from "react";
import {
  PageHeader,
  Text,
  Stack,
  Reflow,
  ProgressDots,
  Button,
  Field,
  LiveTile,
  TextField,
  Theme,
  useTileActivity,
} from "@pane-ui/react";
import s from "./Departures.module.css";

const flights = [
  {
    flight: "SK 462",
    code: "CPH",
    city: "Copenhagen",
    scheduled: 5,
    gate: "A04",
  },
  {
    flight: "TP 629",
    code: "LIS",
    city: "Lisbon",
    scheduled: 9,
    gate: "A08",
    delayed: 18,
  },
  { flight: "EI 315", code: "DUB", city: "Dublin", scheduled: 14, gate: "A12" },
  {
    flight: "AY 806",
    code: "HEL",
    city: "Helsinki",
    scheduled: 22,
    gate: "B03",
    cancelled: true,
  },
  {
    flight: "KL 177",
    code: "AMS",
    city: "Amsterdam",
    scheduled: 26,
    gate: "B07",
  },
  {
    flight: "FR 252",
    code: "EDI",
    city: "Edinburgh",
    scheduled: 30,
    gate: "B11",
  },
];

type Flight = (typeof flights)[number];

const filters = ["All flights", "Boarding", "Disrupted"] as const;
type Filter = (typeof filters)[number];

const lastStep = 6;
const updateMs = 10_000;
const responseMs = 600;

type Feed = {
  step: number;
  phase: "loading" | "updating" | "ready" | "stale";
  retrying: boolean;
  paused: boolean;
};

const initialFeed: Feed = {
  step: 0,
  phase: "loading",
  retrying: false,
  paused: false,
};

function updateFeed(
  feed: Feed,
  action: "refresh" | "finished" | "pause" | "replay",
): Feed {
  switch (action) {
    case "refresh":
      if (
        feed.step >= lastStep ||
        (feed.phase !== "ready" && feed.phase !== "stale")
      )
        return feed;
      return { ...feed, phase: "updating", retrying: feed.phase === "stale" };
    case "finished":
      if (feed.phase === "loading") return { ...feed, phase: "ready" };
      if (feed.phase !== "updating") return feed;
      // The second request times out once per replay. A retry retrieves it.
      if (feed.step === 1 && !feed.retrying) return { ...feed, phase: "stale" };
      return { ...feed, step: feed.step + 1, phase: "ready", retrying: false };
    case "pause":
      return { ...feed, paused: !feed.paused };
    case "replay":
      return initialFeed;
  }
}

function clock(minute: number) {
  return "14:" + String(minute).padStart(2, "0");
}

function flightStatus(flight: Flight, minute: number) {
  const departure = flight.delayed ?? flight.scheduled;
  if (flight.cancelled) return "Cancelled";
  if (minute > departure) return "Departed";
  if (minute >= departure - 5) return "Boarding";
  return flight.delayed ? "Delayed" : "On time";
}

export function DeparturesExample() {
  const [feed, dispatch] = useReducer(updateFeed, initialFeed);
  const [filter, setFilter] = useState<Filter>("All flights");
  const [search, setSearch] = useState("");
  const id = useId();
  const searchInput = useRef<HTMLInputElement>(null);
  const feedRoot = useRef<HTMLDivElement>(null);
  const { visible: inView } = useTileActivity(feedRoot);
  const minute = feed.step * 6;
  const ended = feed.step === lastStep;
  const query = search.trim().toLowerCase();
  const visible = flights.filter((flight) => {
    const status = flightStatus(flight, minute);
    const delayed = flight.delayed && status !== "Departed";
    if (filter === "Boarding" && status !== "Boarding") return false;
    if (filter === "Disrupted" && !delayed && !flight.cancelled) return false;
    return [flight.flight, flight.code, flight.city].some((value) =>
      value.toLowerCase().includes(query),
    );
  });

  useEffect(() => {
    if (feed.phase !== "loading" && feed.phase !== "updating") return;
    const timer = window.setTimeout(() => dispatch("finished"), responseMs);
    return () => window.clearTimeout(timer);
  }, [feed.phase]);
  useEffect(() => {
    if (!inView || feed.phase !== "ready" || feed.paused || ended) return;
    const timer = window.setTimeout(() => dispatch("refresh"), updateMs);
    return () => window.clearTimeout(timer);
  }, [feed.phase, feed.paused, ended, inView]);

  let status = "Updated at " + clock(minute) + " local time.";
  if (feed.phase === "loading") status = "Loading the simulated schedule…";
  else if (feed.phase === "updating") status = "Checking for updates…";
  else if (feed.phase === "stale")
    status =
      "Simulated feed interrupted. Showing the last update from " +
      clock(minute) +
      ".";
  else if (ended) status += " End of the simulated schedule.";
  else if (feed.paused) status += " Automatic updates paused.";

  return (
    <Theme ref={feedRoot} className={s.board} mode="dark" accent="orange">
      <Stack inset>
        <header className={s.header}>
          <div className={s.identity}>
            <svg viewBox="0 0 40 40" aria-hidden="true" focusable="false">
              <path d="M5 32 34 8M13 31l20-17m-4-7 7-1-1 7M6 26v11h12" />
            </svg>
            <PageHeader
              level={2}
              context="Simulated airport feed"
              heading="departures"
              size="compact"
            />
          </div>
          <p className={s.time}>
            <Text variant="caption">Local time</Text>
            <Text variant="metric">{clock(minute)}</Text>
          </p>
        </header>

        <div className={s.connection}>
          <Text as="p" variant="caption" role="status" data-feed={feed.phase}>
            {status}
          </Text>
          <div className={s.commands}>
            <Button
              className={s.control}
              onClick={() => dispatch("pause")}
              disabled={ended}
            >
              {feed.paused
                ? "Resume automatic updates"
                : "Pause automatic updates"}
            </Button>
            <Button
              className={s.control}
              disabled={feed.phase === "loading"}
              loading={feed.phase === "updating"}
              onClick={() => dispatch(ended ? "replay" : "refresh")}
            >
              {ended
                ? "Replay schedule"
                : feed.phase === "stale"
                  ? "Retry feed"
                  : "Refresh now"}
            </Button>
          </div>
        </div>

        <div className={s.search}>
          <Field label="Find a flight" className={s.field}>
            <TextField
              ref={searchInput}
              type="search"
              placeholder="Flight or destination"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </Field>
          <div
            className={s.filters}
            role="group"
            aria-label="Flight status filter"
          >
            {filters.map((value) => (
              <Button
                key={value}
                className={s.control}
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
              >
                {value}
              </Button>
            ))}
          </div>
        </div>

        <section aria-labelledby={id + "flights"} className={s.schedule}>
          <div className={s.listHeader}>
            <h3 id={id + "flights"}>
              <Text variant="title">Flight schedule</Text>
            </h3>
            <Text as="p" variant="caption" aria-live="polite">
              {feed.phase === "loading"
                ? ""
                : visible.length +
                  (visible.length === 1 ? " flight" : " flights")}
            </Text>
          </div>
          {feed.phase === "loading" ? (
            <div className={s.empty}>
              <ProgressDots decorative />
              <Text as="p" variant="caption">
                Waiting for the first update.
              </Text>
            </div>
          ) : visible.length === 0 ? (
            <div className={s.empty}>
              <p>No flights match your filters.</p>
              <Button
                className={s.control}
                onClick={() => {
                  setSearch("");
                  setFilter("All flights");
                  searchInput.current?.focus();
                }}
              >
                Clear filters
              </Button>
            </div>
          ) : (
            <Reflow duration={query ? 0 : undefined}>
              <table role="table" aria-labelledby={id + "flights"}>
                <thead role="rowgroup">
                  <tr role="row">
                    <th role="columnheader" scope="col">
                      Time
                    </th>
                    <th role="columnheader" scope="col">
                      Destination
                    </th>
                    <th role="columnheader" scope="col">
                      Gate
                    </th>
                    <th role="columnheader" scope="col">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody role="rowgroup">
                  {visible.map((flight) => {
                    const status = flightStatus(flight, minute);
                    return (
                      <tr
                        key={flight.flight}
                        role="row"
                        data-reflow={flight.flight}
                      >
                        <td role="cell" className={s.flightTime}>
                          <time>{clock(flight.scheduled)}</time>
                          {flight.delayed && (
                            <small>Est. {clock(flight.delayed)}</small>
                          )}
                        </td>
                        <th
                          role="rowheader"
                          scope="row"
                          className={s.destination}
                        >
                          <span>{flight.city}</span>
                          <small>
                            {flight.code} · {flight.flight}
                          </small>
                        </th>
                        <td role="cell" className={s.gate}>
                          <span aria-hidden="true" className={s.gateLabel}>
                            Gate{" "}
                          </span>
                          {flight.cancelled ? "—" : flight.gate}
                        </td>
                        <td
                          role="cell"
                          className={s.flightStatus}
                          data-status={status}
                        >
                          {status}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Reflow>
          )}
        </section>

        <LiveTile
          className={s.advisory}
          sizing="content"
          label="Airport advisory"
          accessibleLabel="Keep boarding documents at hand. Gates A and B share the same security entrance."
          items={[
            "Keep boarding documents at hand.",
            "Gates A and B share the same security entrance.",
          ]}
          defaultPaused={false}
          intervalMs={7_000}
        />
      </Stack>
    </Theme>
  );
}
