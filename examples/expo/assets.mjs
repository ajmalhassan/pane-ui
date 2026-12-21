// Metro needs local assets. Keep historical reference images in this demo only.
import { copyFile, mkdir } from "node:fs/promises";
const folder = new URL("./start-assets/", import.meta.url);
await mkdir(folder, { recursive: true });
for (const name of [
  "coast.webp",
  "football.png",
  "wedding.png",
  "lenka-everything-at-once.png",
  "lumia-1020.png",
  "README.md",
  ...Array.from({ length: 9 }, (_, i) => "contact-" + i + ".webp"),
]) {
  await copyFile(
    new URL("../../public/images/start/" + name, import.meta.url),
    new URL(name, folder),
  );
}

// Render the demo's original, seamless station loops locally at install time.
import { writeFile } from "node:fs/promises";
const rate = 22050;
const seconds = 8;
const frames = seconds * rate;
const stations = {
  coast: [110, 165, 220, 330],
  forest: [147, 220, 294, 440],
  train: [82, 123, 164, 246],
  orbit: [131, 196, 262, 392],
};
for (const [name, chord] of Object.entries(stations)) {
  const data = Buffer.alloc(44 + frames * 2);
  data.write("RIFF");
  data.writeUInt32LE(data.length - 8, 4);
  data.write("WAVEfmt ", 8);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20);
  data.writeUInt16LE(1, 22);
  data.writeUInt32LE(rate, 24);
  data.writeUInt32LE(rate * 2, 28);
  data.writeUInt16LE(2, 32);
  data.writeUInt16LE(16, 34);
  data.write("data", 36);
  data.writeUInt32LE(frames * 2, 40);
  let seed = 321;
  let noise = 0;
  for (let i = 0; i < frames; i++) {
    const t = i / rate;
    const wave = (hz) => Math.sin(2 * Math.PI * hz * t);
    seed = (seed * 16807) % 2147483647;
    noise +=
      (seed / 1073741824 - 1 - noise) * (name === "forest" ? 0.82 : 0.14);
    const wash =
      name === "train"
        ? Math.pow((1 + wave(2.5)) / 2, 4)
        : (1 + wave(0.125)) / 2;
    const pad = chord.reduce(
      (sum, hz, j) => sum + wave(hz) * (1 + wave((j + 1) / 8)) * 0.048,
      0,
    );
    const air = noise * (name === "orbit" ? 0.02 : 0.19) * (0.25 + wash);
    const edge = Math.min(1, t * 45, (seconds - t) * 45);
    data.writeInt16LE(Math.round((pad + air) * edge * 32767), 44 + i * 2);
  }
  await writeFile(new URL(name + ".wav", folder), data);
}

// Use the web demo's records and calculator in Metro without a second runtime.
import { readFile } from "node:fs/promises";
const model = await readFile(
  new URL("../shared/launcher/model.ts", import.meta.url),
  "utf8",
);
await writeFile(
  new URL("launcher.ts", folder),
  model.replace("@pane-ui/react/icons", "@pane-ui/react-native/icons"),
);
const weather = await readFile(
  new URL("../shared/launcher/weather.ts", import.meta.url),
  "utf8",
);
await writeFile(
  new URL("weather.ts", folder),
  weather.replace('from "./model"', 'from "./launcher"'),
);
