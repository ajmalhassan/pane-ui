import { expect, it } from "vitest";
import { planStartWave } from "../../packages/react/src/startWave";
const screen = { width: 480, height: 800 };
const rect = (id: string, x: number, y: number) => ({
  id,
  x,
  y,
  width: 100,
  height: 100,
});
const tiles = [
  rect("right", 240, 400),
  rect("left", 0, 400),
  rect("top", 0, 0),
  rect("off", 0, -101),
  rect("bottom", 5, 800),
];
it("times visible top-left corners independently of input order and screen scale", () => {
  const plan = planStartWave(screen, tiles, "left");
  expect([...plan.tracks.keys()]).toEqual(["right", "left", "top"]);
  expect(plan.tracks.get("right")?.delay).toBeCloseTo(132.5 * 0.58);
  expect(plan.tracks.get("top")?.delay).toBeCloseTo(265 * 0.58);
  expect(plan.tracks.get("left")?.delay).toBeCloseTo(415 * 0.58);
  expect(plan.duration).toBeCloseTo(456.7);
  const half = planStartWave(
    { width: 240, height: 400 },
    tiles
      .slice()
      .reverse()
      .map(({ x, y, width, height, id }) => ({
        x: x / 2,
        y: y / 2,
        width: width / 2,
        height: height / 2,
        id,
      })),
    "left",
  );
  for (const [key, tile] of plan.tracks)
    expect(half.tracks.get(key)?.delay).toBe(tile.delay);
});
it("clips partial tiles and excludes offscreen or zero-area items from the source delay", () => {
  const targets = [
    rect("partial", -20, -85),
    rect("outside", -100, 0),
    rect("off", 480, 300),
    { ...rect("zero", 1, 1), width: 0 },
  ];
  const plan = planStartWave(screen, targets, "off");
  expect(plan.tracks.size).toBe(1);
  expect(plan.tracks.get("partial")?.delay).toBeCloseTo(265 * 0.58);
  expect(planStartWave(screen, targets, "partial").duration).toBe(303);
  expect(planStartWave(screen, []).duration).toBe(0);
  expect(planStartWave({ ...screen, width: 0 }, tiles).duration).toBe(0);
});
it("returns at ordinary position delays, with no selected hold", () => {
  const plan = planStartWave(screen, tiles, "left", true);
  expect(plan.tracks.get("left")?.delay).toBeCloseTo(192.5 * 0.58);
  expect(plan.duration).toBeCloseTo(453.7);
});

it("matches the seven visible MetroWeb Start targets in study 10 on both legs", () => {
  // Measured via AnimationEffect.getTiming() at 480 × 768, Messaging selected.
  const reference: [string, number, number, number, number][] = [
    ["phone", 24, 22, 254.84635, 254.84635],
    ["people", 246, 22, 199.34635, 199.34635],
    ["messaging", 24, 244, 404.84635, 212.93229],
    ["outlook", 246, 244, 157.43229, 157.43229],
    ["calendar", 24, 466, 171.01823, 171.01823],
    ["ie", 24, 688, 129.10417, 129.10417],
    ["store", 246, 688, 73.60417, 73.60417],
  ];
  const layout = reference.map(([id, x, y]) => ({
    id,
    x,
    y,
    width: id === "calendar" ? 432 : 210,
    height: 210,
  }));
  for (const back of [false, true]) {
    const wave = planStartWave(
      { width: 480, height: 768 },
      layout,
      "messaging",
      back,
      "8.1",
    );
    expect(wave.duration).toBeCloseTo(back ? 554.84635 : 532.84635, 4);
    for (const [id, , , outDelay, inDelay] of reference)
      expect(wave.tracks.get(id)?.delay).toBeCloseTo(
        back ? inDelay : outDelay,
        4,
      );
  }
});

it("keeps the 8.0 Start hinge and slower return independent of the 8.1 reference", () => {
  const out = planStartWave(screen, tiles, "left", false, "8.0");
  const back = planStartWave(screen, tiles, "left", true, "8.0");
  expect(out).toMatchObject({
    pivot: 384,
    depth: 0,
    length: 167,
    angle: -50,
    exponent: 5,
    duration: 582,
  });
  expect(back).toMatchObject({
    pivot: 384,
    depth: 0,
    length: 250,
    angle: -80,
    exponent: 2,
    duration: 515,
  });
  expect(planStartWave(screen, tiles, "left", true, "8.1")).toMatchObject({
    length: 300,
    angle: -50,
    exponent: 5,
  });
});

it("spends more of the default wave turning rather than waiting", () => {
  const out = planStartWave(screen, tiles, "left");
  const back = planStartWave(screen, tiles, "left", true);
  expect(out.length).toBe(216);
  expect(out.tracks.get("top")!.delay).toBeCloseTo(265 * 0.58);
  expect(
    out.tracks.get("left")!.delay - out.tracks.get("top")!.delay,
  ).toBeCloseTo(87);
  expect(out.duration).toBeCloseTo(456.7);
  expect(back.duration).toBeCloseTo(453.7);
  expect(back.length).toBe(300);
});
