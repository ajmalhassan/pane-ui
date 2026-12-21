// Build a self-contained, time-locked comparison from the reference's emitted
// Web Animations keyframes and Pane's published motion samples.
import { build } from "esbuild";
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { resolve, join } from "node:path";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { liveTrack } from "@pane-ui/react/live";
const commit = "8bb64d52c5d614a11ab25d5071c25181a7345d96";
const repo = process.argv[2];
if (!repo) throw Error("Pass a local MetroWeb checkout containing " + commit);
const source = (name) =>
  execFileSync(
    "git",
    ["-C", repo, "show", commit + ":apps/web/src/start/" + name],
    { encoding: "utf8" },
  );
const motion = source("tileFlip.ts");
const tile = source("Tile.tsx");
assert.match(
  tile,
  /duration: 1200,\s*easing: 'cubic-bezier\(0.45, 0, 0.2, 1\)'/,
);
const output = resolve("quality-results/launcher");
mkdirSync(output, { recursive: true });
const code = await build({
  stdin: { contents: motion, loader: "ts", resolveDir: process.cwd() },
  bundle: true,
  write: false,
  format: "iife",
  globalName: "reference",
  define: { "process.env.NODE_ENV": '"production"' },
});
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.addScriptTag({ content: code.outputFiles[0].text });
  const reference = await page.evaluate(async () => {
    const captures = {};
    for (const [i, key] of ["turn", "bounce", "windup", "cell"].entries()) {
      const data = [];
      const el = {
        animate(frames, options) {
          data.push({
            duration: options.duration,
            angles: frames.map((f) =>
              Number(f.transform.split("rotateX(")[1].split("deg")[0]),
            ),
          });
          return { finished: Promise.resolve(), cancel() {} };
        },
      };
      const original = Math.random;
      try {
        Math.random = () => (i === 3 ? 0 : (i + 0.5) / 3);
        await (i === 3 ? window.reference.flipCell : window.reference.flipTile)(
          el,
          () => {},
        );
      } finally {
        Math.random = original;
      }
      captures[key] = data;
    }
    // Query the browser's own easing function for the photo strip.
    const pan = document.body.animate([{ opacity: 0 }, { opacity: 1 }], {
      easing: "cubic-bezier(0.45,0,0.2,1)",
      duration: 1200,
      fill: "both",
    });
    pan.pause();
    captures.pan = Array.from({ length: 1201 }, (_, t) => {
      pan.currentTime = t;
      return -pan.effect.getComputedTiming().progress;
    });
    return captures;
  });
  const rows = [];
  for (const [i, kind] of [
    "turn",
    "bounce",
    "windup",
    "cell",
    "pan",
  ].entries()) {
    const { duration, samples } = liveTrack(kind);
    const ref = reference[kind];
    const strip = kind === "pan";
    const swap = strip ? null : ref[0].duration;
    if (!strip) {
      assert.equal(duration, ref[0].duration + ref[1].duration);
      assert.equal(swap, samples.find((s) => s.incoming).time);
    }
    const points = [];
    let j = 1,
      worst = 0;
    for (let t = 0; t <= duration; t++) {
      while (samples[j].time < t) j++;
      const a = samples[j - 1],
        b = samples[j];
      const face = strip || t < swap ? "front" : "back";
      const pane =
        a[face] + ((b[face] - a[face]) * (t - a.time)) / (b.time - a.time);
      let metro = ref[t];
      if (!strip) {
        const { angles, duration: span } = ref[Number(t >= swap)];
        const pos = ((t < swap ? t : t - swap) / span) * (angles.length - 1);
        const k = Math.floor(pos);
        metro = angles[k] + (angles[Math.ceil(pos)] - angles[k]) * (pos - k);
      }
      worst = Math.max(worst, Math.abs(metro - pane) * (strip ? 100 : 1));
      points.push([metro, pane].map((v) => +v.toFixed(6)));
    }
    rows.push({
      kind,
      name: ["Classic turn", "Bounce", "Wind-up", "Portrait cell", "Photo pan"][
        i
      ],
      duration,
      swap,
      worst: +worst.toFixed(4),
      unit: strip ? "%" : "°",
      points,
    });
  }
  const metrics = rows.map(({ points, ...info }) => info);
  console.table(metrics);
  writeFileSync(
    join(output, "live-comparison.json"),
    JSON.stringify({ commit, metrics }, null, 2),
  );
  const html = readFileSync(
    new URL("live.html", import.meta.url),
    "utf8",
  ).replace("__LIVE_DATA__", JSON.stringify(rows));
  writeFileSync(join(output, "Compare-live-tiles.html"), html);
  await page.setViewportSize({ width: 1030, height: 790 });
  await page.setContent(html);
  for (const item of rows) {
    await page.getByRole("button", { name: item.name }).click();
    await page.locator("input").fill(String(Math.round(0.45 * item.duration)));
    assert.equal(
      await page.locator("input").getAttribute("max"),
      String(item.duration),
    );
  }
  await page.getByRole("button", { name: "Classic turn" }).click();
  await page.locator("input").fill("208");
  await page.screenshot({ path: join(output, "comparison.png") });
} finally {
  await browser.close();
}
