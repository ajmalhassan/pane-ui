const fs = require("fs"),
  path = require("path"),
  esbuild = require("esbuild");
const { execFileSync } = require("node:child_process");
const assert = require("node:assert/strict");
const { chromium } = require("@playwright/test");
const expected = "8bb64d52c5d614a11ab25d5071c25181a7345d96";
const root = path.resolve(__dirname, "../..");
const output = path.join(root, "quality-results", "phone-study");
if (!process.argv[2])
  throw new Error("Pass the path to a local MetroWeb checkout at " + expected);
fs.mkdirSync(output, { recursive: true });
const repo = path.resolve(process.argv[2]),
  pkg = repo + "/packages/metroweb/",
  web = repo + "/apps/web/src/";
assert.equal(
  execFileSync("git", ["-C", repo, "rev-parse", "HEAD"], {
    encoding: "utf8",
  }).trim(),
  expected,
);
async function bundle() {
  const opts = {
    bundle: true,
    write: false,
    jsx: "automatic",
    define: { "process.env.NODE_ENV": '"production"' },
    nodePaths: [path.join(root, "node_modules")],
    alias: { mw: web, metroweb: pkg + "src/index.ts" },
  };
  const { outputFiles } = await esbuild.build({
    ...opts,
    outfile: "demo.js",
    plugins: [
      {
        name: "preview",
        setup(b) {
          b.onLoad({ filter: /MessagingApp\.tsx$/ }, ({ path }) => ({
            contents: fs
              .readFileSync(path, "utf8")
              .replace(
                "function ConversationsPage()",
                "export function ConversationsPage()",
              ),
            loader: "tsx",
          }));
        },
      },
    ],
    stdin: {
      contents: fs.readFileSync(path.join(__dirname, "fixture.jsx"), "utf8"),
      resolveDir: root,
      loader: "tsx",
    },
  });
  const css = esbuild.buildSync({
    ...opts,
    stdin: {
      contents: `@import "${pkg}styles/index.css";@import "${web}index.css";`,
      resolveDir: root,
      loader: "css",
    },
    loader: { ".woff2": "dataurl", ".svg": "dataurl" },
  }).outputFiles[0].text;
  const template = `
body{margin:0;background:black}
#root{display:flex}
.wp-tile-sequence-item[data-size=medium]{grid-column:span 2;grid-row:span 2}
.wp-tile-sequence-item[data-size=wide]{grid-column:span 4;grid-row:span 2}
.wp-tile-sequence-item>.tile{width:100%;height:100%}
.wp-tile-sequence[data-state=exited]{visibility:hidden}
`;
  return (
    "<!doctype html><meta charset=utf-8><style>" +
    css +
    outputFiles[1].text +
    template +
    "</style><div id=root></div><script>" +
    outputFiles[0].text.replaceAll("</script", "<\\/script") +
    "</script>"
  );
}
(async () => {
  const html = await bundle();
  const b = await chromium.launch();
  try {
    const page = await b.newPage({ viewport: { width: 960, height: 800 } });
    page.on("pageerror", (e) => console.log(e.message.slice(0, 150)));
    await page.route("**/*", (r) =>
      r.request().url() === "http://localhost:7018/"
        ? r.fulfill({ body: html, contentType: "text/html" })
        : r.abort(),
    );
    await page.clock.setFixedTime(new Date("2026-12-15T09:41:00"));
    await page.goto("http://localhost:7018/");
    await page.waitForSelector(".wp-tile-sequence-item", { timeout: 3000 });
    await page.evaluate(() => document.fonts.ready);
    // Each reload creates fresh components. Measure actual compositor start times
    // separately from the deterministic seeks. No screenshots during these runs.
    const live = [];
    for (let i = 0; i < 5; i++) {
      if (i) await page.reload();
      await page.waitForSelector(".wp-tile-sequence-item");
      await page.evaluate(() => document.fonts.ready);
      live.push(
        await page.evaluate(async () => {
          const tiles = [[], []],
            apps = [[], []],
            times = [];
          const original = Element.prototype.animate;
          Element.prototype.animate = function (...args) {
            const animation = original.apply(this, args);
            const group = this.matches(
              ".tile[data-feather],.wp-tile-sequence-item",
            )
              ? tiles
              : this.matches(".page-host [data-feather]")
                ? apps
                : null;
            if (group) {
              // Finished animations can be detached before the next animation frame.
              const clock = {};
              animation.ready.then(() => {
                clock.startTime = animation.startTime;
                clock.endTime = animation.effect.getComputedTiming().endTime;
              });
              animation.finished.then(() => {
                clock.finished = true;
              });
              group[
                this.closest(".screen") === document.querySelector(".screen")
                  ? 0
                  : 1
              ].push(clock);
            }
            return animation;
          };
          await new Promise(requestAnimationFrame);
          window.run();
          const deadline = performance.now() + 4000;
          while (
            apps.some(
              (group) =>
                group.length < 5 ||
                group.some((a) => a.startTime == null || !a.finished),
            )
          ) {
            if (performance.now() > deadline)
              throw Error("Launch did not settle " + JSON.stringify(apps));
            times.push(await new Promise(requestAnimationFrame));
          }
          const gap = tiles.map(
            (list, k) =>
              apps[k][0].startTime -
              Math.max(...list.map((a) => a.startTime + a.endTime)),
          );
          return { gap, frames: times.slice(1).map((t, i) => t - times[i]) };
        }),
      );
    }
    console.log(
      "Real-time gaps between the two animation clocks in ms [MetroWeb, Pane]",
      live.map((r) => r.gap),
    );
    await page.reload();
    await page.waitForSelector(".wp-tile-sequence-item");
    await page.evaluate(() => document.fonts.ready);
    const geometry = await page.evaluate(() => {
      window.tiles = [[], []];
      window.apps = [[], []];
      const original = Element.prototype.animate;
      Element.prototype.animate = function (...args) {
        const a = original.apply(this, args);
        const list = this.matches(".tile[data-feather],.wp-tile-sequence-item")
          ? tiles
          : this.matches(".page-host [data-feather]")
            ? apps
            : null;
        if (list) {
          a.pause();
          a.currentTime = 0;
          list[
            this.closest(".screen") === document.querySelector(".screen")
              ? 0
              : 1
          ].push(a);
        }
        return a;
      };
      window.setTimeout = () => 0;
      return [...document.querySelectorAll(".tile-grid")].map((el) =>
        Array.from(el.children, (n) => {
          const { x, y, width, height } = n.getBoundingClientRect();
          return [x % 480, y, width, height];
        }),
      );
    });
    assert.deepEqual(...geometry);
    await page.evaluate(() => window.run());
    const ticks = [],
      trace = [],
      timings = [];
    let offset = 0;
    for (const stage of ["tiles", "apps"]) {
      await page.waitForFunction(
        (stage) => window[stage].every((l) => l.length > 0),
        stage,
        { timeout: 3200 },
      );
      const pairs = await page.evaluate(
        (stage) =>
          window[stage].map((l) =>
            l.map((a) => {
              const { delay, duration } = a.effect.getTiming();
              return [a.effect.target.className, delay, duration];
            }),
          ),
        stage,
      );
      console.log(stage, pairs[0]);
      timings.push(pairs);
      assert.deepEqual(...pairs.map((l) => l.map((x) => x.slice(1))));
      const end = Math.max(...pairs[0].map((x) => x[1] + x[2]));
      for (let i = ticks.length; (i * 25) / 3 < offset + end; i++) {
        const t = (i * 25) / 3;
        const coords = await page.evaluate(
          ({ stage, time }) =>
            window[stage].map((l, k) => {
              l.forEach((a) => (a.currentTime = time));
              return l.map((a) => {
                const el = a.effect.target,
                  r = el.getBoundingClientRect();
                return [
                  r.left - 480 * k,
                  r.top,
                  r.width,
                  r.height,
                  +getComputedStyle(el).opacity,
                ];
              });
            }),
          { stage, time: t - offset },
        );
        trace.push(coords);

        ticks.push({ stage, t });
        if (process.argv.includes("--frames"))
          await page.screenshot({ path: path.join(output, "f" + i + ".png") });
      }
      offset += end;
      await page.evaluate(
        (stage) => window[stage].flat().forEach((a) => a.finish()),
        stage,
      );
    }
    const diff = trace.flatMap(([a, b]) =>
      a.map((r, i) => r.map((v, j) => Math.abs(v - b[i][j]))),
    );
    const bounds = Math.max(...diff.flatMap((r) => r.slice(0, 4))),
      alpha = Math.max(...diff.map((r) => r[4]));
    console.log({ bounds, alpha });
    fs.writeFileSync(
      path.join(output, "results.json"),
      JSON.stringify({ geometry, ticks, timings, trace, bounds, alpha, live }),
    );
    assert.deepEqual(
      timings.map((pair) => pair[0].length),
      [7, 5],
    );
    assert.ok(
      bounds < 0.1 && alpha < 0.001,
      "Check the sampled bounds and opacity",
    );
  } finally {
    await b.close();
  }
})();
