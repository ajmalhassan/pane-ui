// Read the frame history of the already running Pane activity. No input, reset
// or privileged agent is needed on the target phone.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const serial = process.argv[2];
if (!serial) throw Error("Specify the device serial from adb devices.");
const shell = (...args) =>
  execFileSync("adb", ["-s", serial, "shell", ...args], {
    encoding: "utf8",
    maxBuffer: 4 * 1024 * 1024,
  });
const report = shell("dumpsys", "gfxinfo", "ui.pane.home", "framestats");
const samples = [];
for (const block of report.split("---PROFILEDATA---")) {
  const lines = block.trim().split(/\r?\n/);
  if (!lines[0]?.startsWith("Flags,")) continue;
  const headers = lines.shift().split(",");
  for (const line of lines) {
    const row = line.split(",").map(Number);
    const value = (key) => row[headers.indexOf(key)];
    const start = value("IntendedVsync"),
      end = value("FrameCompleted"),
      deadline = value("FrameDeadline");
    if (
      value("Flags") !== 0 ||
      !start ||
      !end ||
      end <= start ||
      end > Number.MAX_SAFE_INTEGER
    )
      continue;
    samples.push({
      ms: (end - start) / 1e6,
      missed: deadline > start ? end > deadline : null,
    });
  }
}
if (!samples.length)
  throw Error(
    "No completed frames. Open Pane Home and exercise the launcher first.",
  );
const times = samples.map((s) => s.ms).sort((a, b) => a - b);
const percentile = (q) =>
  Number(times[Math.ceil(times.length * q) - 1].toFixed(2));
function counter(pattern) {
  const result = report.match(pattern);
  return result ? Number(result[1]) : null;
}
const results = {
  model: shell("getprop", "ro.product.model").trim(),
  android: shell("getprop", "ro.build.version.release").trim(),
  emulator:
    shell("getprop", "ro.kernel.qemu").trim() === "1" ||
    serial.startsWith("emulator-"),
  // The window history is a ring buffer. Keep the full Android counters
  // separately so a slow first swipe cannot disappear from the report.
  sinceReset: {
    rendered: counter(/^Total frames rendered: (\d+)/m),
    janky: counter(/^Janky frames: (\d+)/m),
  },
  sample:
    "Recent unflagged Android window frames, intended vsync to completion",
  frames: times.length,
  withDeadline: samples.filter((s) => s.missed !== null).length,
  overDeadline: samples.filter((s) => s.missed).length,
  p50Ms: percentile(0.5),
  p95Ms: percentile(0.95),
  maxMs: percentile(1),
};
const dir = resolve("quality-results/launcher");
mkdirSync(dir, { recursive: true });
writeFileSync(
  resolve(
    dir,
    results.emulator ? "emulator-frames.json" : "device-frames.json",
  ),
  JSON.stringify(results, null, 2) + "\n",
);
console.log(results);
