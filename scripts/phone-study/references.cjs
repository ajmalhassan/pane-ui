// Source playback stays with the publisher. Seconds refer to the filmed
// action and reveal, milliseconds to the local web and emulator captures.
const fs = require("node:fs");
const path = require("node:path");
const out = "quality-results/launcher/Pane-Home-0.3.5";
const studies = [
  [
    "games-0",
    "Games",
    "33m9tMtZO1o",
    "Scott E · Nokia Lumia",
    14.38,
    15.48,
    "Panorama",
    "Follow the left edge of the games title. The collection is nearly home while the title is still moving. Pane opens a scoreboard instead of an Xbox collection.",
    9,
    4842,
    5420,
  ],
  [
    "office-0",
    "Office",
    "DaVp6nZRA50",
    "Mark Guim · Lumia 800",
    23.95,
    24.65,
    "Panorama",
    "Office opens from the app list. Watch the logo travel past the first section. Pane uses the context line for the title and opens Recent.",
    10,
    15885,
    16450,
  ],
  [
    "music-0",
    "Music",
    "sYRY6S63Buo",
    "Windows Central · Lumia 1520",
    48.16,
    49.56,
    "Panorama",
    "After the green splash, the panorama passes through a neighboring panel. Follow the title relative to the artwork. Web opens a player and Android opens stations. Pane skips the intervening panel.",
    9,
    1025,
    1645,
  ],
  [
    "mail-0",
    "Mail",
    "wWS4XKVag8I",
    "Mark Guim · Windows Phone 7.5",
    28.59,
    29.67,
    "Pivot list",
    "Watch the small account line and folder name appear before the messages. The recording uses the light theme and shows a command strip absent from the sample inbox.",
    12,
    976,
    1540,
  ],
  [
    "wallet-0",
    "Wallet",
    "pm09kyCXA6M",
    "Windows Central · Windows Phone 8.1",
    20.32,
    20.85,
    "Pivot",
    "From All Apps, the selected item lingers. A compact list settles beneath the header. Compare the short entrance only. Pane shows a single loyalty card.",
    11,
    9322,
    9900,
  ],
  [
    "data_sense-0",
    "Data Sense",
    "vEOd-U4M_-8",
    "Booredatwork · Lumia 822",
    126.91,
    127.46,
    "Pivot",
    "The graphic and labels become readable in one beat. Pane groups the storage values beneath the heading. The camera angle limits precise timing.",
    11,
    12757,
    13340,
  ],
  [
    "store-0",
    "Store",
    "V3wN9fr8fxM",
    "Windows Central · Windows Phone 8.1",
    25.08,
    26.15,
    "Pivot",
    "Watch the bottom command strip appear during loading, then the catalog fill as a group. Pane uses a local list. Android shows the empty state because its sample apps are already pinned.",
    11,
    4339,
    4920,
  ],
  [
    "browser-0",
    "Browser",
    "-KDBFy5VZv8",
    "Windows Central · Internet Explorer 8.1",
    14,
    14.71,
    "Surface",
    "The blank browser viewport grows into place as one rectangle. Compare the edges of the view. Pane opens a reading list instead of a live web page.",
    8,
    6620,
    7205,
  ],
  [
    "maps-0",
    "Maps",
    "Wf59vblvGmA",
    "Mark Guim · Lumia 928",
    19.54,
    21.25,
    "Surface",
    "The compass splash clears to one map plane. Only compare the reveal. Pane draws a local walking route and does not simulate the cold start.",
    9,
    16728,
    17310,
  ],
  [
    "camera-0",
    "Camera",
    "vBWv2EyZI3s",
    "Recombu · Lumia 1020",
    37.25,
    39.44,
    "Surface",
    "The camera preview and buttons appear together in landscape. Pane opens from a tile in portrait. The reference uses a hardware button, so only the reveal is comparable.",
    9,
    12509,
    13090,
  ],
  [
    "notes-1",
    "Notes",
    "DaVp6nZRA50",
    "Mark Guim · Lumia 800",
    29.42,
    29.66,
    "Context only",
    "The presenter opens an existing OneNote tile in Office. Pane creates a blank note. The actions differ, so the editor keeps its existing sheet timing.",
    10,
    23670,
    23860,
  ],
  [
    "alarms-1",
    "Alarms",
    "_rrYAIVkLvE",
    "Micro Center · projected Windows Phone 8.1",
    38.61,
    38.83,
    "Context only",
    "The plus button opens the new alarm form. The projection skips intermediate frames and the handset is unconfirmed. Pane keeps the existing sheet timing.",
    10,
    2734,
    2940,
  ],
];
const read = (dir, id) =>
  JSON.parse(
    fs.readFileSync("quality-results/motion/" + dir + "/" + id + ".json"),
  );
fs.mkdirSync(out + "/frames", { recursive: true });
const catalog = studies.map(
  ([id, name, video, source, tap, reveal, preset, note, run, start, entry]) => {
    const before = read("after", id),
      after = read("candidate", id);
    if (before.action !== after.action)
      throw Error("Mismatched actions for " + id);
    const frames = { before: before.items, web: after.items };
    const capture = "quality-results/motion/android/run" + run + ".json";
    if (fs.existsSync(capture)) {
      const list = read("android", "run" + run).items.map(([t, jpg]) => [
        t - start,
        jpg,
      ]);
      frames.android = [
        list.filter(([t]) => t <= -100).at(-1),
        ...list.filter(([t]) => t > -100 && t < 1500),
      ].filter(Boolean);
    }
    fs.writeFileSync(
      out + "/frames/" + id + ".js",
      "receive(" + JSON.stringify(id) + "," + JSON.stringify(frames) + ")",
    );
    const web =
      id === "notes-1"
        ? 210
        : id === "alarms-1"
          ? 235
          : ["camera-0", "mail-0", "music-0"].includes(id)
            ? 570
            : 445;
    return {
      id,
      name,
      video,
      source,
      tap,
      reveal,
      preset,
      note,
      web,
      native: entry - start,
    };
  },
);
fs.writeFileSync(out + "/index.js", "const catalog=" + JSON.stringify(catalog));
fs.copyFileSync(path.join(__dirname, "references.html"), out + "/Review.html");
