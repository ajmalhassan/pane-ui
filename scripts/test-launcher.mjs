import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { writeFileSync } from "node:fs";
const serial = process.argv[2];
assert(
  /^emulator-\d+$/.test(serial),
  "Specify a disposable emulator, e.g. emulator-5562",
);
const pkg = "ui.pane.home",
  out = resolve("quality-results/launcher");
const adb = (...args) =>
  execFileSync("adb", ["-s", serial, ...args], {
    encoding: "utf8",
    timeout: 30000,
  });
const shell = (...args) => adb("shell", ...args);
const home = () =>
  shell(
    "cmd",
    "package",
    "resolve-activity",
    "--brief",
    "-a",
    "android.intent.action.MAIN",
    "-c",
    "android.intent.category.HOME",
  );
const oldHome = home();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const start = () => shell("am", "start", "-W", "-n", pkg + "/.MainActivity");
const screen = () => {
  if (
    !shell("uiautomator", "dump", "/data/local/tmp/pane.xml").includes("dumped")
  )
    return "";
  return shell("cat", "/data/local/tmp/pane.xml");
};
async function tap(title) {
  for (let i = 0; i < 4; i++) {
    const xml = screen();
    console.log(title, i, xml.length);
    if (
      title === "Jump to a letter" &&
      xml.includes("Open Clock") &&
      !xml.includes("EditText")
    ) {
      swipe();
      await wait(1200);
      continue;
    }
    const node = xml
      .split("<node ")
      .find(
        (s) =>
          s.includes('text="' + title + '"') ||
          s.includes('content-desc="' + title + '"'),
      );
    if (node) {
      const [x, y, r, b] = node
        .split('bounds="')[1]
        .split('"')[0]
        .match(/\d+/g)
        .map(Number);
      if (r > x && b > y) {
        shell(
          "input",
          "tap",
          String(Math.floor((x + r) / 2)),
          String(Math.floor((y + b) / 2)),
        );
        await wait(850);
        return;
      }
    }
    await wait(400);
  }
  throw Error("Missing " + title);
}
const apk = out + "/Pane-Launcher.apk";
const entries = execFileSync("unzip", ["-Z1", apk], { encoding: "utf8" });
assert.match(entries, /^assets\/index\.android\.bundle$/m);
assert.match(entries, /^lib\/[^/]+\/libreactnative\.so$/m);
assert.match(entries, /^lib\/[^/]+\/libhermesvm\.so$/m);
assert.doesNotMatch(entries, /^assets\/index\.html$/m);
console.log(adb("install", "--no-incremental", "-r", apk));
assert(
  shell(
    "cmd",
    "package",
    "query-activities",
    "--brief",
    "-a",
    "android.intent.action.MAIN",
    "-c",
    "android.intent.category.HOME",
  ).includes(pkg),
);
shell("am", "force-stop", pkg);
start();
await wait(4200);
const initial = screen();
assert.doesNotMatch(initial, /android\.webkit\.WebView/);
assert.match(initial, /Open Clock/);
await tap("Open Clock");
await wait(800);
assert.match(
  shell("dumpsys", "activity", "activities"),
  /(?:mResumedActivity|topResumedActivity).*deskclock/,
);
shell("input", "keyevent", "BACK");
await wait(1200);
assert.match(screen(), /Open Clock/);
const [w, h] = shell("wm", "size")
  .trim()
  .split(": ")
  .pop()
  .split("x")
  .map(Number);
const swipe = () =>
  shell(
    "input",
    "swipe",
    ...[w * 0.85, h * 0.39, w * 0.12, h * 0.39, 350].map((n) =>
      String(Math.floor(n)),
    ),
  );
swipe();
await wait(1200);
await tap("Jump to a letter");
await tap("Jump to S");
await tap("App actions Settings");
if (!screen().includes("Find on Start")) {
  await tap("Pin to Start");
  await wait(5500);
  assert(screen().includes("Open Settings"), "new tile visible on Start");
}
shell("am", "force-stop", pkg);
start();
await wait(4500);
swipe();
await wait(1200);
await tap("Jump to a letter");
await tap("Jump to S");
await tap("App actions Settings");
assert(screen().includes("Find on Start"));
await tap("Cancel");
await tap("Open Settings");
await wait(1600);
assert.match(
  shell("dumpsys", "activity", "activities"),
  /mResumedActivity.*com.android.settings|topResumedActivity.*com.android.settings/,
);
shell("input", "keyevent", "BACK");
await wait(1200);
assert(screen().includes("Open Settings"));
assert.match(screen(), /App actions Settings/);
shell(
  "am",
  "start",
  "-W",
  "-a",
  "android.intent.action.MAIN",
  "-c",
  "android.intent.category.HOME",
  "-n",
  pkg + "/.MainActivity",
);
await wait(1200);
assert.match(screen(), /Open Clock/);
assert.equal(home(), oldHome);
writeFileSync(
  out + "/integration.txt",
  "PASS: native bundle, Clock round trip, Home intent, discovery, pin persistence, launch Settings, return, unchanged Home\n" +
    oldHome,
);
console.log("Android Home integration passed");
