import {
  threadTransition,
  pageTransitions,
  profileTransition,
} from "../../packages/react/src/detailMotion";
import type { PhoneLeg } from "../../packages/react/src/phoneMotion";
import { it, expect } from "vitest";
import {
  planPhoneMotion,
  phoneSample,
} from "../../packages/react/src/phoneMotion";

const screen = { width: 480, height: 768 };
const part = (id: string, y: number, x = 24) => ({
  id,
  x,
  y,
  width: 210,
  height: 98,
});
const parts = [
  part("title", 12),
  part("tabs", 48),
  part("row", 214),
  part("bottom", 740),
  part("outside", 770),
];
it("hands off at the actual last tile and feathers the app title before its rows", () => {
  const page = planPhoneMotion(screen, parts, { leg: "forwardIn" });
  expect(page.tracks.map((t) => [t.id, t.delay, t.duration])).toEqual([
    ["title", 4.5, 180],
    ["tabs", 18, 180],
    ["row", 80.25, 180],
    ["bottom", 277.5, 180],
  ]);
  expect(page.duration).toBe(457.5);
  expect(page.tracks[0]).toMatchObject({
    angle: 80,
    pivot: 288,
    depth: 100,
    originX: 216,
    originY: 372,
  });
  expect(phoneSample(page.tracks[0], 0).opacity).toBe(0);
  expect(phoneSample(page.tracks[0], 1).angle).toBe(0);
});
it("separates Start, alphabetized rows and app row selection", () => {
  const list = planPhoneMotion(screen, parts, {
    leg: "forwardOut",
    preset: "apps",
    selectedId: "row",
  });
  expect(list.tracks[2].delay).toBeCloseTo(145 * (1 - 12 / 768) + 150);
  expect(list.tracks[2].duration).toBe(128);
  const push = planPhoneMotion(screen, parts, {
    leg: "forwardOut",
    selectedId: "row",
  });
  expect(push.tracks[2].delay).toBe(417.5);
  expect(push.duration).toBe(519.5);
  expect(
    planPhoneMotion(screen, parts, { leg: "backwardIn", selectedId: "row" })
      .tracks[2],
  ).toMatchObject({ delay: 80.25, duration: 144 });
});
it("keeps virtual coordinates across phone sizes and distinguishes whole pages, hubs and sheets", () => {
  const plan = planPhoneMotion({ width: 240, height: 384 }, [part("x", 107)], {
    leg: "forwardIn",
  });
  expect(plan.tracks[0].delay).toBe(80.25);
  expect(planPhoneMotion(screen, [], { leg: "forwardIn" }).duration).toBe(300);
  expect(
    planPhoneMotion(screen, parts, { leg: "forwardIn", preset: "hub" })
      .duration,
  ).toBe(985);
  expect(
    planPhoneMotion(screen, parts, { leg: "backwardOut", preset: "sheet" })
      .duration,
  ).toBe(270);
  expect(
    planPhoneMotion(screen, parts, { leg: "backwardOut", preset: "drop" })
      .duration,
  ).toBe(150);
  expect(
    planPhoneMotion(screen, parts, { leg: "forwardIn", version: "8.0" })
      .tracks[3],
  ).toMatchObject({ duration: 350, delay: 220 });
});

it("matches the five measured MetroWeb Messaging arrivals in study 11", () => {
  const expected = [6.375, 15.052734375, 57.94921875, 93.498046875, 129.046875];
  const grid = [17, 40.140625, 154.53125, 249.328125, 344.125].map((y, i) =>
    part("row" + i, y),
  );
  const plan = planPhoneMotion(screen, grid, { leg: "forwardIn" });
  expect(plan.tracks.map((t) => t.delay)).toEqual(expected);
  expect(plan.duration).toBeCloseTo(309.046875, 5);
  const pose = phoneSample(plan.tracks[0], 0.5);
  expect(pose.angle).toBeCloseTo(6.0747, 2);
  expect(pose.opacity).toBe(1);
});
it("preserves the independent title, content, and background layer offsets", () => {
  const layers = (["title", "content", "background"] as const).map((role) => ({
    ...part(role, 0),
    role,
  }));
  const plan = planPhoneMotion(screen, layers, {
    leg: "forwardIn",
    preset: "hub",
  });
  expect(plan.tracks.map((t) => phoneSample(t, 0).x)).toEqual([
    0, 1640, 1240, 1040,
  ]);
  expect(plan.tracks.map((t) => phoneSample(t, 1).x)).toEqual([0, 0, 0, 0]);
});
it("keeps the carried title out of the stagger and gives it its own overshoot", () => {
  const plan = planPhoneMotion(
    screen,
    [{ ...part("name", 23), role: "title" }, part("row", 190)],
    { leg: "forwardIn", continuum: true },
  );
  const title = plan.tracks[0];
  expect(title.kind).toBe("label");
  expect(title.delay).toBe(0);
  expect(phoneSample(title, 0)).toMatchObject({
    opacity: 0,
    scale: 1.5,
    tilt: 50,
    y: 200,
  });
  expect(phoneSample(title, 100 / 350).y).toBeCloseTo(-40);
  expect(phoneSample(title, 1)).toMatchObject({
    opacity: 1,
    scale: 1,
    tilt: 0,
    y: 0,
  });
});

it("splits measured thread and profile tracks at the stack handoff", () => {
  const screen = { width: 210, height: 350 };
  const items = [
    { ...part("heading", 0), role: "title" as const },
    part("name", 100),
    { ...part("actions", 310), role: "bar" as const, height: 31 },
  ];
  for (const transition of [threadTransition, profileTransition]) {
    const plan = (leg: PhoneLeg) =>
      planPhoneMotion(screen, items, { leg, transition, selectedId: "name" });
    const out = plan("forwardOut"),
      into = plan("forwardIn");
    expect(out.duration).toBe(150);
    expect(out.duration + into.duration).toBe(630);
    const sample = (i: number, ms: number) =>
      phoneSample(into.tracks[i], (ms - out.duration) / into.duration);
    expect(sample(0, 310).opacity).toBe(0);
    expect(sample(1, 310).opacity).toBe(1);
    expect(
      sample(2, transition === threadTransition ? 451 : 457).y,
    ).toBeCloseTo(-4);
    expect(sample(2, 630).y).toBe(0);
    if (transition === threadTransition) {
      const folded = phoneSample(out.tracks[1], 84 / 150);
      expect(folded.y).toBeCloseTo(43);
      expect(folded.scaleX).toBeCloseTo(1.29);
      expect(folded.scaleY).toBeCloseTo(0.85);
      expect(sample(0, 401).y).toBeCloseTo(-15);
      expect(into.tracks[1].sequence?.offsets).toContain((302 - 150) / 480);
    } else {
      const profile = phoneSample(out.tracks[1], 97 / 150);
      expect(profile.x).toBeCloseTo(78);
      expect(profile.y).toBeCloseTo(43);
      expect(sample(1, 297).y).toBeCloseTo(54);
    }
    const back = plan("backwardOut"),
      restore = plan("backwardIn");
    expect(back.duration + restore.duration).toBe(690);
    expect(phoneSample(back.tracks[1], 150 / back.duration).y).toBeCloseTo(39);
    expect(phoneSample(restore.tracks[1], 1)).toMatchObject({
      opacity: 1,
      scaleX: 1,
      scaleY: 1,
      x: 0,
      y: 0,
    });
  }
});
it("keeps bottom commands out of the selected row wait and bounds long lists", () => {
  const action = { ...part("bar", 1120), role: "bar" as const };
  const tall = { width: 360, height: 1200 };
  const rows = parts.slice(0, 3);
  const options = { leg: "forwardOut" as const, selectedId: "row" };
  const run = planPhoneMotion(tall, [...rows, action], options);
  expect(run.duration).toEqual(planPhoneMotion(tall, rows, options).duration);
  expect(run.tracks.at(-1)).toMatchObject({
    kind: "bar",
    delay: 0,
    duration: 84,
  });
  expect(
    planPhoneMotion(tall, [part("last", 1170)], { leg: "forwardIn" }).duration,
  ).toBe(480);
  const panel = (leg: PhoneLeg) =>
    planPhoneMotion(tall, [], { leg, preset: "panel" }).tracks[0];
  expect(phoneSample(panel("forwardIn"), 0.25).y).toBe(
    phoneSample(panel("backwardOut"), 0.75).y,
  );
});

it("gives panoramas one travelling collection with a slower title and independent commands", () => {
  const hub = [
    { ...part("title", 0), role: "title" as const },
    { ...part("section", 60), role: "heading" as const },
    part("row", 500),
    { ...part("commands", 710), role: "bar" as const },
  ];
  const [title, section, row, bar] = planPhoneMotion(screen, hub, {
    preset: "panorama",
    leg: "forwardIn",
  }).tracks;
  const at = (t: typeof row, ms: number) => phoneSample(t, ms / t.duration);
  expect(at(title, 240).x).toBeGreaterThan(at(section, 240).x * 2);
  expect(at(row, 240)).toEqual(at(section, 240));
  expect(at(row, 240).opacity).toBe(1);
  expect(at(title, 0).opacity).toBe(0);
  expect(at(title, 800).x).toBe(0);
  expect(bar.kind).toBe("bar");
  const small = planPhoneMotion({ width: 240, height: 384 }, [hub[0]], {
    preset: "panorama",
    leg: "forwardIn",
  });
  expect(at(small.tracks[0], 240).x).toBeCloseTo(at(title, 240).x / 2);
});

it("keeps full-bleed surfaces together and stages pivot chrome ahead of the list", () => {
  const surface = planPhoneMotion(screen, parts, {
    preset: "surface",
    leg: "forwardIn",
  });
  expect(surface.tracks).toHaveLength(1);
  expect(surface.tracks[0].id).toBe("");
  expect(phoneSample(surface.tracks[0], 0).scale).toBeLessThan(1);
  expect(phoneSample(surface.tracks[0], 1)).toMatchObject({
    opacity: 1,
    scale: 1,
  });
  const pivot = planPhoneMotion(
    screen,
    [
      { ...parts[0], role: "title" },
      parts[2],
      parts[3],
      { ...parts[1], role: "bar" },
    ],
    { preset: "pivot", leg: "forwardIn" },
  );
  const [title, a, b, bar] = pivot.tracks;
  expect(a.delay).toBeGreaterThan(title.delay);
  expect(a.delay).toBe(b.delay);
  // The Wallet card and Data Sense graphic are visible by this point.
  expect(phoneSample(a, (80 - a.delay) / a.duration).opacity).toBeGreaterThan(
    0.75,
  );
  expect(bar.delay).toBeLessThan(a.delay);
  const inbox = planPhoneMotion(screen, parts, {
    leg: "forwardIn",
    preset: "pivot-list",
  });
  expect(inbox.tracks[2].delay).toBeGreaterThan(inbox.tracks[1].delay);
  expect(inbox.tracks[3].delay).toBe(240);
  for (const preset of [
    "pivot",
    "pivot-list",
    "panorama",
    "surface",
  ] as const) {
    expect(
      planPhoneMotion(screen, [], { leg: "forwardIn", preset }).tracks,
    ).toHaveLength(1);
    for (const leg of ["forwardOut", "backwardIn", "backwardOut"] as const)
      expect(planPhoneMotion(screen, parts, { leg, preset })).toEqual(
        planPhoneMotion(screen, parts, { leg }),
      );
  }
});

it("carries only the selected mail row and brings the inbox back together", () => {
  const edge = pageTransitions.reader;
  const selected = edge("forwardOut", parts[2], true, 480);
  expect(selected.sample(0.5).opacity).toBeGreaterThan(0.6);
  expect(selected.sample(0.5).x).toBeGreaterThan(80);
  expect(edge("forwardOut", parts[1], false, 480).sample(0.5).opacity).toBe(0);
  const heading = edge(
    "forwardIn",
    { ...parts[0], role: "heading" },
    false,
    480,
  );
  expect(heading.sample(270 / heading.duration).x).toBeGreaterThan(90);
  expect(edge("forwardIn", parts[2], false, 480).sample(0.53).opacity).toBe(0);
  expect(edge("backwardIn", parts[2], true, 480).sample(0.6)).toEqual(
    edge("backwardIn", parts[1], false, 480).sample(0.6),
  );
});
it("turns a whole view and never staggers the controls on a surface", () => {
  for (const options of [
    { preset: "turnstile" } as const,
    { preset: "picker" } as const,
    { transition: pageTransitions.surface },
  ]) {
    const plan = planPhoneMotion(screen, parts, {
      leg: "forwardIn",
      ...options,
    });
    expect(plan.tracks.map((t) => t.id)).toEqual([""]);
    expect(phoneSample(plan.tracks[0], 1)).toMatchObject({
      opacity: 1,
      scale: 1,
      y: expect.closeTo(0),
    });
  }
});
it("lands each part at rest on entry and starts at rest on exit", () => {
  for (const edge of [
    pageTransitions.reader,
    pageTransitions.document,
    pageTransitions.editor,
    pageTransitions.surface,
  ])
    for (const leg of [
      "forwardIn",
      "forwardOut",
      "backwardIn",
      "backwardOut",
    ] as const)
      for (const role of ["bar", "title", "row", "content"] as const) {
        const sequence = edge(leg, { ...parts[1], role }, true, 480);
        const {
          opacity = 1,
          x = 0,
          y = 0,
          scale = 1,
        } = sequence.sample(leg.endsWith("In") ? 1 : 0);
        expect([opacity, Math.abs(x), Math.abs(y), scale]).toEqual([
          1, 0, 0, 1,
        ]);
        expect(sequence.offsets[0]).toBe(0);
        expect(sequence.offsets.at(-1)).toBe(1);
      }
});

it("bounds smooth heading travel to its column and stages rows after it", () => {
  const column = [
    { ...part("heading", 0), role: "heading" as const },
    part("row", 160),
  ];
  const plan = (leg: PhoneLeg) =>
    planPhoneMotion({ width: 1440, height: 800 }, column, {
      leg,
      preset: "smooth",
    });
  const [heading, row] = plan("forwardIn").tracks;
  expect(heading.delay).toBe(0);
  expect(row.delay).toBeGreaterThan(heading.delay);
  expect(phoneSample(heading, 0).x).toBeCloseTo(210 * 0.18);
  expect(phoneSample(heading, 0).opacity).toBeCloseTo(0.28);
  expect(phoneSample(heading, 0.5).x).toBeLessThan(10);
  expect(phoneSample(heading, 1)).toMatchObject({ x: 0, opacity: 1 });
  const out = plan("backwardOut");
  expect(out.duration).toBe(130);
  expect(phoneSample(out.tracks[0], 1).opacity).toBeCloseTo(0.22);
  expect(phoneSample(out.tracks[1], 1).opacity).toBe(0);
});
