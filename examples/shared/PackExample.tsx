"use client";
import { useId, useRef, useState } from "react";
import {
  PageHeader,
  BoardButton,
  Button,
  Checkbox,
  IconButton,
  Field,
  Progress,
  Reflow,
  Text,
  ViewTransition,
  TextField,
  Theme,
  TileBoard,
} from "@pane-ui/react";
import s from "./Pack.module.css";

const trips = [
  {
    id: "hills",
    name: "Highlands",
    sky: "#11676b",
    items: [
      "Trail shoes",
      "Rain jacket",
      "Headlamp",
      "Water bottle",
      "Trail map",
    ],
  },
  {
    id: "sea",
    name: "Seaside",
    sky: "#096e99",
    items: ["Swimwear", "Beach towel", "Sunscreen", "Sandals", "Sunglasses"],
  },
  {
    id: "city",
    name: "City break",
    sky: "#b04661",
    items: ["Travel card", "Charger", "Walking shoes", "Camera", "Tickets"],
  },
];

export function Landscape({ trip }: { trip: string }) {
  return (
    <svg
      viewBox="0 0 200 200"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <g>
        <circle cx="134" cy="53" r="27" fill="#ffd785" />
        {trip === "hills" ? (
          <>
            <path d="M0 120 58 38 97 91 132 70 200 135V200H0" fill="#85c4b2" />
            <path d="m36 69 22-31 25 34-23-10-9 12-5-10" fill="#edffff" />
            <path d="M0 145 70 122 165 83 200 120V200H0" fill="#265654" />
            <path d="M0 105 130 153 200 126V200H0" fill="#0d3739" />
          </>
        ) : trip === "sea" ? (
          <>
            <path d="M0 95H200V200H0" fill="#23b7c3" />
            <path
              d="M94 98h70m-55 10h60m-61 11h43"
              stroke="#fff9c8"
              strokeWidth="3"
            />
            <path
              d="M24 91h61L74 103H33L24 91M53 32v54H27M58 50v36h21"
              fill="#ffffff"
            />
            <path d="M0 149Q60 109 120 135T200 129V200H0" fill="#053c59" />
          </>
        ) : (
          <>
            <path
              d="M0 80H40V55H66V98H102V75H154V105H200V200H0"
              fill="#7f344f"
            />
            <path
              d="M0 132H36V93H69V126H99V101H144V118H160V50H182V80H200V200H0"
              fill="#381f43"
            />
            <path
              d="M44 106h17m-17 10h17m46-2h27m-27 10h27m33-53h7m-7 9h7"
              stroke="#ffba73"
              strokeWidth="4"
              strokeDasharray="5 5"
            />
          </>
        )}
      </g>
    </svg>
  );
}
type Item = { id: number; name: string; packed: boolean };
export function PackExample() {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<"forward" | "backward">("forward");
  const [lists, setLists] = useState<Item[][]>(() =>
    trips.map((trip) =>
      trip.items.map((name, id) => ({ id, name, packed: false })),
    ),
  );
  const next = useRef(100);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [removed, setRemoved] = useState<{ item: Item; at: number } | null>(
    null,
  );
  const input = useRef<HTMLInputElement>(null);
  const formId = useId();
  const list = lists[index];
  const progressId = useId();
  const counts = lists.map(
    (items) => items.filter((item) => item.packed).length,
  );
  const packed = counts[index];
  function update(items: Item[]) {
    setLists((old) => old.map((prior, i) => (i === index ? items : prior)));
  }
  function add() {
    const name = draft.trim();
    if (
      !name ||
      list.some((item) => item.name.toLowerCase() === name.toLowerCase())
    ) {
      setError(
        name ? "That item is already on the list." : "Enter an item to pack.",
      );
      input.current?.focus();
      return;
    }
    update([...list, { id: next.current++, name, packed: false }]);
    setDraft("");
    setError("");
    setRemoved(null);
    input.current?.focus();
  }
  return (
    <Theme className={s.pack}>
      <section className={s.trips} aria-label="Trips">
        <PageHeader
          level={2}
          context="Weekend planner"
          heading="ready to go?"
          className={s.header}
        />
        <TileBoard
          linearize
          aria-label="Destinations"
          role="group"
          groups={[
            {
              rows: ["hills hills sea sea city city"],
              rowsAt: { narrow: ["hills sea city"] },
              items: trips.map((trip, i) => ({
                id: trip.id,
                content: (
                  <BoardButton
                    className={s.scene}
                    treatment="poster"
                    badge={counts[i] || undefined}
                    aria-describedby={progressId + i}
                    style={{ backgroundColor: trip.sky }}
                    aria-pressed={index === i}
                    label={trip.name}
                    artwork={<Landscape trip={trip.id} />}
                    onClick={() => {
                      if (i === index) return;
                      setDirection(i < index ? "backward" : "forward");
                      setIndex(i);
                      setDraft("");
                      setError("");
                      setRemoved(null);
                    }}
                  />
                ),
              })),
            },
          ]}
        />
        {trips.map((trip, i) => (
          <span hidden key={trip.id} id={progressId + i}>
            {counts[i]} of {lists[i].length} items packed
          </span>
        ))}
        <Text as="p" variant="metric" className={s.count} role="status">
          {list.length && packed === list.length
            ? "All packed!"
            : `${packed} of ${list.length} packed`}
        </Text>
        <Progress
          label="Packing progress"
          value={packed}
          max={list.length || 1}
        />
        <p className={s.note}>
          Each trip keeps its own list until you reload the page.
        </p>
      </section>
      <section
        className={s.list}
        aria-label={trips[index].name + " packing list"}
      >
        <ViewTransition viewKey={trips[index].id} direction={direction}>
          <h3>
            <Text variant="title">{trips[index].name}</Text>
          </h3>
          <Reflow>
            <ul>
              {list.map((item, at) => (
                <li
                  key={item.id}
                  data-reflow={item.id}
                  data-packed={item.packed}
                >
                  <Checkbox
                    checked={item.packed}
                    label={item.name}
                    onChange={() =>
                      update(
                        list.map((entry) =>
                          entry.id === item.id
                            ? { ...entry, packed: !entry.packed }
                            : entry,
                        ),
                      )
                    }
                  />
                  <IconButton
                    variant="subtle"
                    label={"Remove " + item.name}
                    icon={
                      <svg viewBox="0 0 24 24" fill="none">
                        <path
                          d="M5 5 19 19M19 5 5 19"
                          stroke="currentColor"
                          strokeWidth="2"
                        />
                      </svg>
                    }
                    onClick={() => {
                      setRemoved({ item, at });
                      update(list.filter((entry) => entry.id !== item.id));
                      input.current?.focus();
                    }}
                  />
                </li>
              ))}
            </ul>
          </Reflow>
          {!list.length && <p>Nothing here yet. Add your first item below.</p>}
        </ViewTransition>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            add();
          }}
        >
          <Field label="Add an item" error={error} controlId={formId}>
            <TextField
              ref={input}
              maxLength={60}
              placeholder="Spare socks"
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value);
                setError("");
              }}
            />
          </Field>
          <Button type="submit" variant="accent">
            Add
          </Button>
        </form>
        {removed && (
          <div className={s.undo}>
            <span role="status">Removed {removed.item.name}</span>
            <Button
              onClick={() => {
                const copy = list.slice();
                copy.splice(removed.at, 0, removed.item);
                update(copy);
                setRemoved(null);
                input.current?.focus();
              }}
            >
              Undo
            </Button>
          </div>
        )}
      </section>
    </Theme>
  );
}
