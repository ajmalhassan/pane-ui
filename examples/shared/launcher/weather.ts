import { useEffect, useRef, useState } from "react";
import type { LocalRecord } from "./model";

type Sky = "rain" | "cloud" | "sun" | "snow";
type Day = [sky: Sky, high: number, low: number];
interface City {
  id: string;
  name: string;
  wind: number;
  humidity: number;
  // Two consecutive observations and a five-day outlook in Celsius.
  now: [number, number];
  days: [Day, Day, Day, Day, Day];
}

export const cities: City[] = [
  {
    id: "sea",
    name: "Seattle",
    wind: 14,
    humidity: 83,
    now: [12, 13],
    days: [
      ["rain", 15, 8],
      ["cloud", 16, 10],
      ["sun", 19, 12],
      ["cloud", 18, 11],
      ["rain", 14, 10],
    ],
  },
  {
    id: "tyo",
    name: "Tokyo",
    wind: 9,
    humidity: 57,
    now: [21, 23],
    days: [
      ["sun", 24, 15],
      ["sun", 26, 16],
      ["rain", 19, 14],
      ["cloud", 20, 13],
      ["sun", 23, 14],
    ],
  },
  {
    id: "lon",
    name: "London",
    wind: 22,
    humidity: 68,
    now: [14, 12],
    days: [
      ["cloud", 17, 9],
      ["rain", 14, 8],
      ["rain", 13, 7],
      ["cloud", 16, 9],
      ["sun", 19, 11],
    ],
  },
  {
    id: "cpt",
    name: "Cape Town",
    wind: 26,
    humidity: 49,
    now: [24, 26],
    days: [
      ["sun", 28, 17],
      ["cloud", 24, 16],
      ["rain", 21, 14],
      ["sun", 25, 16],
      ["sun", 27, 16],
    ],
  },
  {
    id: "hel",
    name: "Helsinki",
    wind: 12,
    humidity: 89,
    now: [-4, -3],
    days: [
      ["snow", -2, -8],
      ["snow", -3, -7],
      ["cloud", 0, -4],
      ["sun", 3, -2],
      ["cloud", 2, -5],
    ],
  },
  {
    id: "bom",
    name: "Mumbai",
    wind: 11,
    humidity: 87,
    now: [28, 27],
    days: [
      ["rain", 31, 24],
      ["rain", 30, 23],
      ["cloud", 32, 25],
      ["sun", 34, 26],
      ["rain", 32, 25],
    ],
  },
  {
    id: "nyc",
    name: "New York",
    wind: 16,
    humidity: 52,
    now: [16, 17],
    days: [
      ["cloud", 19, 12],
      ["sun", 21, 14],
      ["cloud", 20, 13],
      ["rain", 18, 12],
      ["sun", 22, 14],
    ],
  },
  {
    id: "syd",
    name: "Sydney",
    wind: 18,
    humidity: 63,
    now: [23, 24],
    days: [
      ["sun", 26, 17],
      ["rain", 21, 16],
      ["cloud", 23, 15],
      ["sun", 26, 18],
      ["cloud", 24, 17],
    ],
  },
];

const conditions = {
  rain: "Showers",
  sun: "Sunny",
  cloud: "Cloudy",
  snow: "Snow",
};
const days = ["Today", "Tomorrow"];
export function outlook(city: City, date = new Date()) {
  return city.days.map(([sky, high, low], index) => {
    const day = new Date(date);
    day.setDate(day.getDate() + index);
    return {
      sky,
      high,
      low,
      condition: conditions[sky],
      label:
        index < 2
          ? days[index]
          : day.toLocaleDateString("en-US", { weekday: "long" }),
    };
  });
}

// The first ID is the place shown on Start. Keep unknown IDs out of the
// picker and retain a usable default if the entire saved list is invalid.
export function weatherSnapshot(rows: LocalRecord[]) {
  const ids = rows
    .find((row) => row.id === "weather/places")
    ?.text.split(",") ?? ["sea", "tyo", "lon"];
  const saved = [...new Set(ids)].flatMap((id) =>
    cities.filter((city) => city.id === id),
  );
  if (!saved.length) saved.push(cities[0]);
  const city = saved[0];
  const hour =
    rows.find((row) => row.id === "weather/hour")?.text === "1" ? 1 : 0;
  const forecast = outlook(city);
  return {
    saved,
    city,
    hour,
    forecast,
    temperature: city.now[hour],
    today: forecast[0],
  };
}

export interface WeatherProps {
  active: boolean;
  rows: LocalRecord[];
  save: (entry: LocalRecord) => void;
}

function record(key: string, text: string) {
  return {
    id: "weather/" + key,
    title: "Weather",
    text,
    enabled: true,
    when: Date.now(),
  };
}

export function useWeather({ rows, save, active }: WeatherProps) {
  const snapshot = weatherSnapshot(rows);
  const { city, saved, hour } = snapshot;
  const [section, select] = useState("now");
  const [request, start] = useState<"load" | "refresh" | "retry" | null>(
    "load",
  );
  const [failed, fail] = useState(false);
  const [refreshes, count] = useState(0);
  // The launcher supplies a new save callback when its clock ticks.
  // Keep the request running across those unrelated renders.
  const persist = useRef(save);
  useEffect(() => {
    persist.current = save;
  }, [save]);

  // Replay a local station feed. Its second refresh drops out once. Only
  // completed observations reach the live tile, even if the user switches
  // cities or goes Home mid-request.
  useEffect(() => {
    if (!request || !active) return;
    const timer = setTimeout(() => {
      start(null);
      if (request === "load") return;
      if (request === "refresh" && refreshes === 1) {
        fail(true);
        return;
      }
      count(refreshes + 1);
      persist.current(record("hour", String(1 - hour)));
    }, 550);
    return () => clearTimeout(timer);
  }, [request, city, hour, refreshes, active]);

  function update(next: City[]) {
    if (!next.length) return;
    if (next[0] !== city) {
      start("load");
      fail(false);
      count(0);
    }
    save(record("places", next.map((item) => item.id).join(",")));
  }

  return {
    ...snapshot,
    section,
    select,
    busy: !!request,
    failed,
    status: failed
      ? "Sample feed interrupted. Showing the last report."
      : request
        ? "Loading sample weather…"
        : "Sample data · °C · " + (hour === 0 ? "2" : "3") + " pm local time",
    refresh() {
      if (request) return;
      start(failed ? "retry" : "refresh");
      fail(false);
    },
    open(item: City) {
      update([item, ...saved.filter((place) => place !== item)]);
      select("now");
    },
    remove(item: City) {
      update(saved.filter((place) => place !== item));
    },
    available: cities.filter((item) => !saved.includes(item)),
    details: [
      ["High / low", snapshot.today.high + "° / " + snapshot.today.low + "°"],
      ["Wind", city.wind + " km/h"],
      ["Humidity", city.humidity + "%"],
    ],
  };
}

// Both renderers draw the same paper-cut landscape in a 360 × 210 view box.
export function landscape(sky: Sky) {
  const [air, haze, ridge, forest] = {
    rain: ["#13405c", "#4898ac", "#34647d", "#12374c"],
    sun: ["#275885", "#ffa760", "#b35151", "#492944"],
    cloud: ["#374777", "#bf9cbd", "#635987", "#302c50"],
    snow: ["#385381", "#a1d9eb", "#6886aa", "#22375a"],
  }[sky];
  const layers = [
    { fill: air, d: "M0 0H360V210H0Z" },
    { fill: haze, opacity: 0.45, d: "M0 104L360 22V210H0Z" },
    { fill: haze, d: "M0 140L360 75V210H0Z" },
    { fill: "#fff5bb", d: "M264 30a34 34 0 1 0 0 68a34 34 0 1 0 0-68" },
  ];
  if (sky !== "sun")
    layers.push(
      {
        fill: "#fff",
        opacity: 0.65,
        d: "M175 66h116a14 14 0 0 0-17-16a29 29 0 0 0-55-2a17 17 0 0 0-25 8a14 14 0 0 0-19 10",
      },
      {
        fill: ridge,
        d: "M240 84h120V53a22 22 0 0 0-17 5a28 28 0 0 0-52 8a17 17 0 0 0-24 8a23 23 0 0 0-27 10",
      },
    );
  layers.push(
    {
      fill: ridge,
      d: "M0 135L75 107L120 124L202 94L234 115L293 85L360 120V210H0Z",
    },
    {
      fill: "#fff",
      opacity: 0.75,
      d: "M260 102L293 85L329 104L304 98L292 105L286 96Z",
    },
    { fill: forest, opacity: 0.72, d: "M0 103L154 153L242 131L360 154V210H0Z" },
    { fill: forest, d: "M0 155L133 179L360 117V210H0Z" },
    { fill: "#071727", opacity: 0.92, d: "M0 160L169 187L360 148V210H0Z" },
    {
      fill: "#071727",
      d: "M298 168l14-28h-7l10-21h-5l9-23 10 23h-5l10 21h-7l14 28ZM265 177l11-24h-6l10-24 10 24h-6l12 24Z",
    },
  );
  if (sky === "rain" || sky === "snow")
    layers.push({
      fill: "#fff",
      opacity: sky === "rain" ? 0.54 : 0.85,
      d: Array.from(
        { length: 52 },
        (_, i) =>
          "M" +
          ((i * 67) % 360) +
          " " +
          ((i * 43) % 184) +
          (sky === "rain"
            ? "l-5 12h1.5l5-12Z"
            : "a2 2 0 1 0 0 4a2 2 0 1 0 0-4"),
      ).join(""),
    });
  layers.push({ fill: "#061429", opacity: 0.48, d: "M0 0H140L206 210H0Z" });
  return layers;
}
