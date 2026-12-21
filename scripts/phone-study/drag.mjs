// Capture the actual two Start implementations. The only injected element is
// the pointer indicator, which is transparent to hit-testing.
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { setTimeout as wait } from "node:timers/promises";
import assert from "node:assert/strict";
const dir = resolve("quality-results/rearrange");
mkdirSync(dir + "/study", { recursive: true });
execFileSync(
  process.execPath,
  ["scripts/phone-study/metro-start.cjs", process.argv[2]],
  { stdio: "inherit" },
);
const browser = await chromium.launch();
try {
  for (const name of ["metro", "react"]) {
    const metro = name === "metro";
    const viewport = metro
      ? { width: 480, height: 800 }
      : { width: 1280, height: 900 };
    const context = await browser.newContext({
      viewport,
      recordVideo: { dir, size: viewport },
    });
    const page = await context.newPage();
    await page.goto(
      pathToFileURL(
        metro
          ? dir + "/metro.html"
          : resolve("quality-results/launcher/Pane-Launcher.html"),
      ).href,
    );
    await page
      .locator(metro ? ".tile-grid" : ".wp-launch")
      .first()
      .waitFor();
    await page.waitForTimeout(1350);
    const bounds = metro
      ? { x: 0, y: 0, ...viewport }
      : await page.locator(".wp-launch").boundingBox();
    const selector = metro ? ".tile-grid>*" : "[data-launch-id]";
    const tile = await page.locator(selector).nth(3).boundingBox();
    await page.evaluate(() => {
      const dot = document.createElement("div");
      dot.style.cssText =
        "pointer-events:none;width:22px;height:22px;border-radius:50%;border:2px solid white;background:#ffffff70;position:fixed;z-index:99999;display:none;transform:translate(-50%,-50%);box-shadow:0 0 5px black";
      document.body.append(dot);
      window.addEventListener(
        "pointerdown",
        () => (dot.style.display = "block"),
        true,
      );
      window.addEventListener(
        "pointermove",
        (e) => {
          dot.style.left = e.clientX + "px";
          dot.style.top = e.clientY + "px";
        },
        true,
      );
      window.addEventListener(
        "pointerup",
        () => (dot.style.display = "none"),
        true,
      );
    });
    const start = performance.now();
    const until = async (ms) =>
      wait(Math.max(0, ms - (performance.now() - start)));
    const x = tile.x + tile.width * 0.52,
      y = tile.y + tile.height * 0.5;
    const edge = bounds.y + bounds.height - 18;
    await page.mouse.move(x, y);
    await until(780);
    await page.mouse.down();
    for (const [t0, t1, x0, y0, x1, y1] of [
      [2340, 3100, x, y, x, edge],
      [
        4700,
        5570,
        x,
        edge,
        bounds.x + 0.245 * bounds.width,
        bounds.y + 0.72 * bounds.height,
      ],
    ]) {
      await until(t0);
      for (let i = 1; i <= 43; i++) {
        const t = (1 - Math.cos((Math.PI * i) / 43)) / 2;
        await until(t0 + ((t1 - t0) * i) / 43);
        await page.mouse.move(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t);
      }
    }
    await until(5720);
    await page.mouse.up();
    await until(7250);
    const order = await page
      .locator(selector)
      .evaluateAll((items) =>
        items.map(
          (el) =>
            el.getAttribute("data-launch-id") || el.getAttribute("aria-label"),
        ),
      );
    console.log(name, order.slice(0, 10));
    if (!metro) assert(order.indexOf("camera") > 3);
    await page.close();
    await context.close();
    const file = await page.video().path();
    const seconds = Number(
      execFileSync("ffprobe", [
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "csv=p=0",
        file,
      ]),
    );
    const even = (n) => Math.round(n / 2) * 2;
    execFileSync("ffmpeg", [
      "-loglevel",
      "error",
      "-y",
      "-ss",
      String(Math.max(0, seconds - 7.25)),
      "-i",
      file,
      "-vf",
      `crop=${even(bounds.width)}:${even(bounds.height)}:${even(bounds.x)}:${even(bounds.y)},tpad=stop_mode=clone:stop_duration=1`,
      "-t",
      "7",
      "-an",
      "-c:v",
      "libx264",
      "-crf",
      "16",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      dir + "/study/" + name + ".mp4",
    ]);
  }
} finally {
  await browser.close();
}
