// Run only on a disposable emulator with Pane Home open on its initial layout.
// Coordinates assume 720x1600, 280 dpi.
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
const serial = process.env.ANDROID_SERIAL;
if (!/^emulator-\d+$/.test(serial ?? ""))
  throw Error("Set ANDROID_SERIAL for the disposable test emulator");
const adb = (...args) =>
  execFileSync("adb", ["-s", serial, ...args], { encoding: "utf8" });
if (
  !adb("shell", "wm size").includes("720x1600") ||
  !adb("shell", "dumpsys activity activities").match(
    /ResumedActivity.*ui\.pane\.home/,
  )
)
  throw Error("Open Pane Home at 720x1600 first");
const output = "quality-results/rearrange/study";
mkdirSync(output, { recursive: true });
const file = "/data/local/tmp/pane-start-" + Date.now() + ".mp4";
const touches = adb("shell", "settings get system show_touches").trim();
const path = [];
function line(x, y, endX, endY, frames) {
  for (let i = 1; i <= frames; i++) {
    const t = (1 - Math.cos((Math.PI * i) / frames)) / 2;
    path.push(
      "input motionevent MOVE " +
        Math.round(x + t * (endX - x)) +
        " " +
        Math.round(y + t * (endY - y)) +
        "; sleep .010",
    );
  }
}
line(530, 544, 530, 1524, 32);
path.push("sleep 1.58");
line(530, 1524, 175, 1000, 33);
try {
  adb("shell", "settings put system show_touches 1");
  adb(
    "shell",
    [
      "screenrecord --time-limit 8 --bit-rate 10000000 " + file + " & pid=$!",
      "sleep .84",
      "input motionevent DOWN 530 544",
      "sleep 1.55",
      ...path,
      "sleep .12",
      "input motionevent UP 175 1000",
      "wait $pid",
    ].join("\n"),
  );
  adb("pull", file, output + "/android.mp4");
} finally {
  adb(
    "shell",
    touches === "null"
      ? "settings delete system show_touches"
      : "settings put system show_touches " + touches,
  );
}
