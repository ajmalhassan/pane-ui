import { expect, it } from "vitest";
import {
  cities,
  outlook,
  weatherSnapshot,
} from "../../examples/shared/launcher/weather";
import { renderToStaticMarkup } from "react-dom/server";
import {
  alphabetKeys,
  indexApps,
  restorePins,
  editPins,
  launcherLayout,
  measureFrames,
} from "../../packages/react/src/launcher";
import { Glyph, glyphPaths, commands } from "../../packages/react/src/icons";
import {
  calculate,
  phoneApps,
  readLibrary,
  saveRecord,
  shoppingList,
  tilePreview,
} from "../../examples/shared/launcher/model";
const apps = [
  { id: "1:a/Foo", label: "Mail" },
  { id: "2:a/Foo", label: "Mail" },
  { id: "c", label: "École" },
  { id: "d", label: "9 songs" },
];
it("groups and filters without conflating two profiles or accented characters", () => {
  expect(indexApps(apps, "mai")[0].items.map((x) => x.id)).toEqual([
    "1:a/Foo",
    "2:a/Foo",
  ]);
  expect(indexApps(apps, "ecole")[0].key).toBe("E");
  expect(indexApps(apps, "").map((x) => x.key)).toEqual(["#", "E", "M"]);
});
it("holds unavailable pins across a partial inventory and prunes only confirmed removals", () => {
  const initial = launcherLayout(["2:a/Foo", "1:a/Foo", "c"]);
  const wide = editPins(
    initial,
    { type: "resize", id: "c", span: { columns: 4, rows: 2 } },
    apps,
  );
  expect(restorePins(wide, apps.slice(2), false)).toEqual(wide);
  expect(
    restorePins(wide, apps.slice(1), true)?.map((x) => [x.id, x.span.columns]),
  ).toEqual([
    ["2:a/Foo", 2],
    ["c", 4],
  ]);
  expect(restorePins([wide[0], wide[0]], apps, true)).toBeNull();
  expect(restorePins([], apps, true)).toEqual([]);
  expect(editPins(wide, { type: "pin", id: "missing" }, apps)).toBe(wide);
});
it("calculates frame misses from the chosen device refresh rate", () => {
  const s = measureFrames([0, 10, 20, 40, 70, 80], 100);
  expect(s).toMatchObject({ frames: 5, missed: 3, p95: 30, worst: 30 });
  expect(measureFrames([10], 60).frames).toBe(0);
});
it("renders every command and app icon on a consistent view box", () => {
  for (const name of [
    ...Object.values(commands),
    ...phoneApps.map((a) => a.icon),
  ]) {
    const mark = renderToStaticMarkup(<Glyph name={name} label="action" />);
    expect(mark).toContain('aria-label="action"');
    expect(mark).toContain('viewBox="0 0 256 256"');
    expect(glyphPaths[name]).toMatch(/^M/);
  }
});
it("handles successive calculator operations, decimals, negative values and recovery", () => {
  expect(calculate(["1", ".", "2", "+", "3", "×", "2", "="])).toBe("8.4");
  expect(calculate(["1", "÷", "0", "="])).toBe("Error");
  expect(calculate(["7", "±", "−", "3", "="])).toBe("-10");
  expect(calculate(["1", "÷", "0", "=", "C", "4", "0", "%"])).toBe("0.4");
});
it("updates local records by identity and rejects broken storage", () => {
  const a = {
    id: "x",
    title: "coffee",
    text: "at six",
    when: 123,
    enabled: true,
  };
  const saved = saveRecord(saveRecord([], a), { ...a, title: "tea" });
  expect(readLibrary(JSON.stringify(saved))).toEqual([{ ...a, title: "tea" }]);
  expect(readLibrary('[{"title":5}]')).toEqual([]);
  expect(readLibrary("{")).toEqual([]);
});

it("keeps groceries in order and previews only outstanding items after restoring", () => {
  const milk = newRecord("shopping", "milk");
  const bread = newRecord("shopping", "bread");
  const eggs = newRecord("shopping", "eggs");
  const rows = [milk, newRecord("notes", "coupon"), bread, eggs];
  const checked = saveRecord(rows, { ...bread, enabled: false });
  const restored = readLibrary(JSON.stringify(checked));
  expect(shoppingList(restored)).toMatchObject({
    items: [milk, { ...bread, enabled: false }, eggs],
    remaining: [milk, eggs],
    status: "2 left · 1 in cart",
  });
  expect(tilePreview("shopping", restored, 0)?.text).toBe("eggs");
  expect(shoppingList([checked[2]]).summary).toBe("all done");
  expect(shoppingList([]).summary).toBe("empty list");
});

import { liveTrack } from "../../packages/react/src/liveTracks";
import { classicPins, starterPins } from "../../examples/shared/launcher/model";
it("keeps the classic layout intact when apps join the catalog", () => {
  expect(classicPins).toHaveLength(19);
  expect(restorePins(classicPins, phoneApps, true)).toEqual(classicPins);
  expect(new Set(phoneApps.map((a) => a.id)).size).toBe(phoneApps.length);
  for (const layout of [classicPins, starterPins])
    expect(layout.some((pin) => pin.id === "shopping")).toBe(false);
  expect(classicPins.find((t) => t.id === "camera")?.span.columns).toBe(1);
  expect(starterPins.map((t) => t.span.columns)).toEqual([
    2, 2, 2, 1, 1, 1, 1, 4, 4,
  ]);
});
it("preserves the measured face handoffs, undershoot, anticipation and pan", () => {
  for (const [kind, end, swap] of [
    ["turn", 750, 250],
    ["bounce", 625, 40],
    ["windup", 458, 209],
    ["cell", 1000, 120],
  ] as const) {
    const t = liveTrack(kind);
    expect(t.duration).toBe(end);
    expect(t.samples[0].front).toBe(0);
    expect(t.samples.at(-1)?.back).toBeCloseTo(0);
    expect(t.samples.find((s) => s.time === swap)?.incoming).toBe(true);
    expect(
      t.samples.filter((s) => s.time < swap).every((s) => !s.incoming),
    ).toBe(true);
  }
  expect(
    liveTrack("bounce").samples.find((s) => s.time === 183)?.back,
  ).toBeCloseTo(35);
  expect(
    liveTrack("bounce").samples.find((s) => s.time === 417)?.back,
  ).toBeCloseTo(-6);
  expect(
    liveTrack("windup").samples.find((s) => s.time === 125)?.front,
  ).toBeCloseTo(-30);
  expect(liveTrack("pan").duration).toBe(1200);
  expect(liveTrack("pan").samples.at(-1)).toMatchObject({ front: -1, back: 0 });
});

import {
  calendarMonth,
  calendarPeriod,
  readout,
  utilityPage,
  shiftMonth,
  newRecord,
  eventStart,
} from "../../examples/shared/launcher/model";
it("clamps short months and builds local weeks around leap day and year boundaries", () => {
  const feb = shiftMonth(new Date(2024, 0, 31), 1);
  expect([feb.getMonth(), feb.getDate()]).toEqual([1, 29]);
  const cells = calendarMonth(feb, []).cells;
  expect(cells[0].date.getDay()).toBe(1);
  expect(cells.at(-1)?.date.getDay()).toBe(0);
  expect(cells.filter((cell) => !cell.outside)).toHaveLength(29);
  expect(shiftMonth(new Date(2026, 0, 1), -1).getFullYear()).toBe(2025);
  const when = eventStart(feb, new Date(2024, 1, 29, 23, 45));
  expect(new Date(when).getDate()).toBe(29);
});
it("marks and sorts only the selected local day's calendar events", () => {
  const day = new Date(2026, 2, 8);
  const items = [
    newRecord("calendar", "late", "", new Date(2026, 2, 8, 23, 59).getTime()),
    newRecord("calendar", "tomorrow", "", new Date(2026, 2, 9).getTime()),
    newRecord("notes", "unrelated", "", day.getTime()),
    newRecord("calendar", "early", "", day.getTime()),
  ];
  const month = calendarMonth(day, items);
  expect(month.events.map((event) => event.title)).toEqual(["early", "late"]);
  expect(month.cells.find((cell) => cell.selected)?.count).toBe(2);
});

it("keeps calculator memory across C and groups only the integer part", () => {
  expect(
    readout(calculate(["9", "6", "0", "0", "M+", "C", "4", "+", "MR", "="])),
  ).toBe("9,604");
  expect(calculate(["7", "M+", "MC", "MR"])).toBe("0");
  expect(readout("1000.0001")).toBe("1,000.0001");
});
it("shows the same Monday to Sunday week across New Year and pages by local dates", () => {
  const day = new Date(2026, 11, 31, 12);
  const period = calendarPeriod(day, [], "week", day);
  expect(period.week.map((cell) => cell.date.getDate())).toEqual([
    28, 29, 30, 31, 1, 2, 3,
  ]);
  expect(period.shift(1).getDate()).toBe(7);
  expect(period.next).toBe("next week");
  expect(calendarPeriod(day, [], "day").shift(1).getDate()).toBe(1);
});

it("puts an exact app first while retaining partial names and duplicate profiles", () => {
  const items = [
    { id: "os", label: "Play Store" },
    { id: "local", label: "store" },
    { id: "work", label: "Store" },
    { id: "more", label: "App Store" },
  ];
  expect(
    indexApps(items, " store ").flatMap((s) => s.items.map((a) => a.id)),
  ).toEqual(["local", "work", "more", "os"]);
});

it("explains why pinning is unavailable in a locked or complete catalog", () => {
  expect(utilityPage("store", [], [], true)).toMatchObject({
    list: [],
    description: expect.stringContaining("locked"),
  });
  expect(
    utilityPage(
      "store",
      [],
      phoneApps.map((a) => a.id),
    ),
  ).toMatchObject({ list: [], description: "All apps are pinned to Start" });
});

it("keeps the alphabet stable during search and includes other scripts once", () => {
  const keys = alphabetKeys(indexApps([...apps, { id: "zh", label: "微信" }]));
  expect(keys.map((k) => k.key).join("")).toBe("#ABCDEFGHIJKLMNOPQRSTUVWXYZ微");
  expect(keys.filter((k) => k.enabled).map((k) => k.key)).toEqual([
    "#",
    "E",
    "M",
    "微",
  ]);
  expect(alphabetKeys(indexApps(apps, "mai")).filter((k) => k.enabled)).toEqual(
    [{ key: "M", enabled: true }],
  );
});

it("restores known weather stations in order and rolls the forecast across years", () => {
  const station = {
    ...newRecord("weather", "Weather"),
    id: "weather/places",
    text: "gone,hel,hel,sea",
  };
  const other = newRecord("notes", "packing list");
  const rows = saveRecord([station, other], {
    ...station,
    id: "weather/hour",
    text: "1",
  });
  const snapshot = weatherSnapshot(readLibrary(JSON.stringify(rows)));
  expect(snapshot.saved.map((city) => city.name)).toEqual([
    "Helsinki",
    "Seattle",
  ]);
  expect(snapshot.temperature).toBe(-3);
  expect(snapshot.today.condition).toBe("Snow");
  expect(weatherSnapshot([{ ...station, text: "gone" }]).city.name).toBe(
    "Seattle",
  );
  expect(
    outlook(cities[0], new Date(2025, 11, 30)).map((day) => day.label),
  ).toEqual(["Today", "Tomorrow", "Thursday", "Friday", "Saturday"]);
  expect(rows).toContain(other);
});
