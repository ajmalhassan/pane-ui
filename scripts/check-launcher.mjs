// Exercise the shipping HTML directly, with all network access blocked.
import { chromium } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { measureFrames } from "@pane-ui/react/launcher";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const browser = await chromium.launch();
const dir = resolve("quality-results/launcher");
try {
  const context = await browser.newContext({
    viewport: { width: 1260, height: 900 },
    offline: true,
    reducedMotion: "no-preference",
  });
  const page = await context.newPage();
  const failures = [];
  page.on("pageerror", (e) => failures.push(e.message));
  page.on("request", (req) => {
    if (/^https?:/.test(req.url())) failures.push(req.url());
  });
  page.setDefaultTimeout(5000);
  await page.goto(pathToFileURL(dir + "/Pane-Launcher.html").href);
  const button = (name) => page.getByRole("button", { name, exact: true });
  const press = (name) => button(name).click();
  async function audit(label) {
    const result = await new AxeBuilder({ page }).include("main").analyze();
    for (const issue of result.violations)
      failures.push([label, issue.id, issue.nodes[0]?.html]);
  }
  await button("Open messaging").waitFor();
  await page.screenshot({ path: dir + "/start.png" });
  await audit("Start");
  await page.evaluate(() => {
    window.framesInTrip = [];
    function tick(ts) {
      if (window.framesInTrip) {
        window.framesInTrip.push(ts);
        requestAnimationFrame(tick);
      }
    }
    requestAnimationFrame(tick);
  });
  await press("Open messaging");
  await page.getByRole("heading", { name: "threads" }).waitFor();
  await page.waitForTimeout(1150);
  await press("Back");
  await button("Open messaging").waitFor();
  await page.waitForTimeout(1200);
  const times = await page.evaluate(() => {
    const data = window.framesInTrip;
    delete window.framesInTrip;
    return data;
  });
  const intervals = times
    .slice(1)
    .map((time, i) => time - times[i])
    .sort((a, b) => a - b);
  const median = intervals[Math.floor(intervals.length / 2)];
  const estimatedHz = Math.round(1000 / median);
  const timings = {
    scenario:
      "Offline Chromium requestAnimationFrame, Start to Messaging and Back",
    median,
    estimatedHz,
    ...measureFrames(times, estimatedHz),
  };
  writeFileSync(dir + "/browser-frames.json", JSON.stringify(timings, null, 2));
  console.log(timings);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await press("All apps");
  await audit("All Apps");
  await press("Open settings");
  await audit("Settings");
  await press("Classic layout");
  await button("Open mail").waitFor();
  await page.reload();
  await button("Open mail").waitFor();
  await page.screenshot({ path: dir + "/classic.png" });
  await audit("Classic");
  for (const [app, action, detail] of [
    ["games", "Point for blue", "1 — 0"],
    ["wallet", "Add stamp", "1 / 10 stamps"],
    ["browser", "Using tiles", "Hold a tile, pick a size"],
    ["maps", "park", "Lake path"],
    ["mail", "Weekend plans", "Meet at the station at ten."],
    ["office", "New document", "new note"],
  ]) {
    await press("Open " + app);
    await press(action);
    await page
      .locator("[data-phone-current]")
      .getByText(detail)
      .first()
      .waitFor();
    await press("Start");
  }
  await press("Edit tiles");
  await press("Edit wallet");
  await press("Unpin");
  await press("Open store");
  await press("Pin wallet");
  await button("Open wallet").waitFor();
  assert.deepEqual(failures, []);
  console.log(
    "Offline file, four axe scans, local utilities and repinning passed.",
  );
} finally {
  await browser.close();
}
