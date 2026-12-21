// Run from the workspace root after capturing inside-base and inside.
// External recordings stay with their publishers. All exported frames are Pane.
const fs = require("node:fs"),
  sharp = require("sharp");
const out = "quality-results/launcher/Pane-Home-0.3.6",
  base = "quality-results/motion/";
const sources = {
  lumia: ["no8WVvu5db4", "Nobel Tech · Lumia 625"],
  office: ["DaVp6nZRA50", "Mark Guim · Lumia 800"],
  mail: ["wWS4XKVag8I", "Mark Guim · Windows Phone 7.5"],
  people: ["LzJKt_xyIWQ", "Nokia · People demo"],
  alarms: ["_rrYAIVkLvE", "Micro Center · WP 8.1 projection"],
};
const catalog = [];
function add(id, name, preset, note, ref, tap = 0) {
  const [video, source] = sources[ref] || [];
  catalog.push({
    id,
    name,
    preset,
    note,
    video,
    source,
    tap,
    reveal: tap,
    inside: true,
    web: 0,
    native: 0,
  });
}
function pair(app, a, b, name, open, back, preset, notes, ref, times = []) {
  const ids = [a, b].map((i) => app + "-" + i);
  for (const [i, action] of [open, back].entries()) {
    add(
      ids[i],
      name + " · " + action,
      preset,
      Array.isArray(notes) ? notes[i] : notes,
      times[i] ? ref : undefined,
      times[i],
    );
    catalog.at(-1).pair = ids[1 - i];
  }
}
pair(
  "office",
  3,
  4,
  "Office",
  "Recent → saved note",
  "Back to recent",
  "Document",
  [
    "Watch the old title rise and fade. The saved document appears before the strip finishes changing. The original is OneNote inside Office.",
    "Zero starts when Saving disappears. The original saves edits first. Pane returns without a simulated save delay.",
  ],
  "office",
  [29.56, 59.68],
);
pair(
  "mail",
  1,
  2,
  "Mail",
  "Inbox → message",
  "Back to inbox",
  "Reader",
  [
    "Watch the sender separate from the preview, then the subject arrive from the right. This is a Windows Phone 7.5 reference. The handset model is unconfirmed.",
    "The reader drops away and the inbox returns as a group. The presenter opens another message before going Back. The reference has a command strip that Pane’s offline reader lacks.",
  ],
  "mail",
  [90.55, 119.35],
);
pair(
  "phone",
  4,
  5,
  "Phone",
  "Speed dial → contacts",
  "Back to speed dial",
  "Contact picker",
  "Watch the incoming heading cross the outgoing pivot. The Lumia contact list is empty. Pane has sample contacts.",
  "lumia",
  [37.12, 41.3],
);
pair(
  "phone",
  1,
  2,
  "Phone",
  "History → keypad",
  "Dismiss keypad",
  "Panel",
  "Follow the edge of the keypad. History stays in place underneath it.",
  "lumia",
  [21.1, 26.96],
);
add(
  "phone-3",
  "Phone · History → speed dial",
  "Pivot",
  "Compare the first change of emphasis and the row that follows it.",
  "lumia",
  29.86,
);
add(
  "phone-6",
  "Phone · Speed dial → history",
  "Pivot",
  "Reverse tab change. No timed reverse sample.",
);
pair(
  "calendar",
  5,
  7,
  "Calendar",
  "Week → day",
  "Day → month",
  "Turnstile",
  "The cue follows the menu dismissal. Watch the heading and the calendar turn on the same plane. This changes view without adding to history.",
  "lumia",
  [102.76, 106.84],
);
add(
  "calendar-2",
  "Calendar · Month → week",
  "Turnstile",
  "The same view change applied in the other direction.",
);
add(
  "calendar-3",
  "Calendar · Next week",
  "Period",
  "Compare horizontal travel within a view with the turn when changing views.",
  "lumia",
  96.9,
);
add(
  "calendar-6",
  "Calendar · View menu",
  "Menu",
  "The menu opens over the day view. Only the surrounding sequence is available for comparison.",
  "lumia",
  106.3,
);
pair(
  "calendar",
  8,
  9,
  "Calendar",
  "Next month",
  "Previous month",
  "Period",
  "Horizontal movement within the month view.",
);
pair(
  "calendar",
  10,
  11,
  "Calendar",
  "New event",
  "Back to month",
  "Editor",
  "The existing date stays selected after closing the editor.",
);
pair(
  "calendar",
  13,
  14,
  "Calendar",
  "Choose date",
  "Dismiss date",
  "Swivel",
  "The selector stays mounted through dismissal. Back should leave the editor in place.",
);
pair(
  "calendar",
  15,
  16,
  "Calendar",
  "Choose time",
  "Dismiss time",
  "Swivel",
  "The selector closes independently of the event draft.",
);
pair(
  "messaging",
  1,
  2,
  "Messaging",
  "Threads → conversation",
  "Back to threads",
  "Conversation",
  "Look for the last visible name and the order of the bubble, title and controls. The conversation lengths differ.",
  "lumia",
  [60.143, 67.117],
);
pair(
  "messaging",
  3,
  6,
  "Messaging",
  "New message",
  "Back to threads from recipients",
  "Editor",
  "The recipient list is a separate step in the stack.",
);
pair(
  "messaging",
  4,
  5,
  "Messaging",
  "Recipient → chat",
  "Back to recipients",
  "Conversation",
  "This route reuses the measured conversation motion.",
);
pair(
  "people",
  1,
  2,
  "People",
  "Contacts → profile",
  "Back to contacts",
  "Profile",
  [
    "Compare the selected name, portrait and heading. The Nokia demo uses a different contact and a light theme.",
    "The demo cuts to the list around 18.52 s. Keep the hold visible. Pane uses the continuous conversation return as a proxy.",
  ],
  "people",
  [13.4, 17.8],
);
pair(
  "people",
  7,
  8,
  "People",
  "Profile → message",
  "Back from message",
  "Conversation",
  "The profile opens the conversation without selecting a thread row.",
);
pair(
  "people",
  9,
  11,
  "People",
  "Profile → phone",
  "Back to profile",
  "Surface",
  "The number opens in the keypad. The first Back dismisses the keypad. The second returns to the contact.",
);
add(
  "people-10",
  "People · Dismiss keypad",
  "Panel",
  "The call history remains behind the keypad.",
);
for (const [i, name] of [
  [3, "Together"],
  [4, "What’s new"],
  [5, "All"],
])
  add(
    "people-" + i,
    "People · " + name,
    "Hub",
    "Watch the tabs track the heading while the panel settles.",
  );
pair(
  "photos",
  1,
  4,
  "Photos",
  "Albums → grid",
  "Back to albums",
  "Album",
  "The original shows the album covers and the photo viewer separately. There is no continuous album selection to time.",
);
pair(
  "photos",
  2,
  3,
  "Photos",
  "Grid → photo",
  "Back to grid",
  "Photo",
  "The original opens a screenshot from All. Pane opens a landscape photo from Camera Roll. Compare the moving edge and the return of the grid.",
  "lumia",
  [173.34, 179.012],
);
pair(
  "camera",
  2,
  3,
  "Camera",
  "Camera roll",
  "Back to viewfinder",
  "Surface",
  "The sample camera opens the Photos hub. Its scene is a local illustration.",
);
pair(
  "alarms",
  1,
  4,
  "Alarms",
  "New alarm",
  "Back to alarms",
  "Editor",
  [
    "Context only. The projected recording skips intermediate frames. The handset is unconfirmed.",
    "Dismissal retains the alarm list.",
  ],
  "alarms",
  [38.75],
);
pair(
  "alarms",
  2,
  3,
  "Alarms",
  "Choose time",
  "Dismiss time",
  "Swivel",
  [
    "Context only. The projected wheel is visible around 46.8 s.",
    "Back returns to the alarm draft.",
  ],
  "alarms",
  [46.8],
);
pair(
  "alarms",
  5,
  6,
  "Alarms",
  "Edit alarm",
  "Back from edit",
  "Editor",
  "An existing alarm uses the same editor as a new one.",
);
pair(
  "notes",
  3,
  4,
  "Notes",
  "Open saved note",
  "Back to notes",
  "Document",
  "Office supplies the saved-note motion. The standalone Notes list in Pane is different.",
  "office",
  [29.56, 59.68],
);
for (const name of ["Notes", "Office"])
  pair(
    name.toLowerCase(),
    1,
    2,
    name,
    "New note",
    "Back from new note",
    "Editor",
    "Blank editor with a bottom entry. The saved document in Office uses a different transition.",
  );
pair(
  "browser",
  1,
  2,
  "Browser",
  "Reading list → guide",
  "Back to reading list",
  "Reader",
  "The sample is an offline reading list. It inherits Mail’s reading motion.",
);
pair(
  "maps",
  1,
  2,
  "Maps",
  "Route → station",
  "Back to route",
  "Surface",
  "The offline map and destination move together.",
);
pair(
  "music",
  3,
  4,
  "Music",
  "Stations → player",
  "Back to stations",
  "Station",
  "Android has a station detail screen. The web example changes tracks in place.",
);
for (const [id, name] of [
  ["calculator-1", "Calculator"],
  ["settings-1", "Settings"],
  ["wallet-1", "Wallet"],
  ["games-1", "Games"],
  ["music-1", "Music"],
  ["store-1", "Store"],
  ["data_sense-0", "Data Sense"],
])
  add(
    id,
    name +
      " · " +
      (id.startsWith("store")
        ? "Pin to Start"
        : id.startsWith("data")
          ? "Overview"
          : "Inline change"),
    "No detail screen",
    id.startsWith("store")
      ? "Pinning returns to Start. It does not push a detail page."
      : id.startsWith("data")
        ? "The sample has a single overview. This is its entrance from Start."
        : "The control updates the current screen. There is no extra Back step.",
  );
// Milliseconds on the Android screenrecord PTS clock. Select the first
// visible response, including menu dismissal. A gap holds the prior frame.
const native = {
  "phone-6": [25, 13625],
  "people-5": [26, 5325],
  "wallet-1": [25, 2625],
  "data_sense-0": [25, 5260],
  "photos-1": [23, 2875],
  "photos-2": [23, 4405],
  "photos-3": [23, 6135],
  "photos-4": [23, 7425],
  "alarms-5": [24, 7243],
  "alarms-6": [24, 8592],
  "calculator-1": [24, 12925],
  "games-1": [24, 24890],
  "people-1": [22, 2470],
  "people-2": [22, 1020],
  "people-3": [22, 12620],
  "people-4": [22, 13820],
  "people-7": [22, 4005],
  "people-8": [22, 5470],
  "people-9": [22, 6990],
  "people-10": [22, 8505],
  "people-11": [22, 9870],
  "calendar-15": [21, 4110],
  "calendar-16": [21, 5555],
  "calendar-11": [21, 6760],
  "messaging-1": [21, 11710],
  "messaging-2": [21, 13175],
  "messaging-3": [21, 14640],
  "messaging-4": [21, 16040],
  "messaging-5": [21, 17675],
  "messaging-6": [21, 19090],
  "mail-1": [17, 2770],
  "mail-2": [17, 3995],
  "browser-1": [13, 8370],
  "browser-2": [13, 9754],
  "phone-1": [17, 8660],
  "phone-2": [17, 9875],
  "phone-3": [18, 2687],
  "phone-4": [18, 4120],
  "phone-5": [18, 5370],
  "calendar-2": [20, 3760],
  "calendar-3": [20, 4976],
  "calendar-5": [20, 7225],
  "calendar-6": [20, 8425],
  "calendar-7": [20, 9455],
  "calendar-8": [20, 10694],
  "calendar-9": [20, 11859],
  "calendar-10": [20, 13025],
  "calendar-13": [20, 14458],
  "calendar-14": [20, 15975],
  "maps-1": [14, 10228],
  "maps-2": [14, 11462],
  "music-3": [14, 16410],
  "music-4": [14, 17825],
  "camera-2": [14, 3975],
  "camera-3": [14, 5645],
  "alarms-1": [15, 2755],
  "alarms-2": [15, 4040],
  "alarms-3": [15, 5500],
  "alarms-4": [15, 6700],
  "office-1": [15, 11340],
  "office-2": [15, 12720],
  "office-3": [16, 7065],
  "office-4": [16, 8460],
  "notes-1": [15, 17405],
  "notes-2": [15, 18790],
  "notes-3": [16, 645],
  "notes-4": [16, 2235],
};
const read = (dir, id) =>
  JSON.parse(fs.readFileSync(base + dir + "/" + id + ".json"));
async function shrink(items) {
  let last = -Infinity,
    result = [];
  for (const [t, frame] of items) {
    if (t - last < 19 || t > 1080) continue;
    last = t;
    const buf = await sharp(Buffer.from(frame, "base64"))
      .resize(240)
      .jpeg({ quality: 84 })
      .toBuffer();
    result.push([t, buf.toString("base64")]);
  }
  return result;
}
async function build() {
  fs.mkdirSync(out + "/frames", { recursive: true });
  const template = fs
    .readFileSync(__dirname + "/references.html", "utf8")
    .replaceAll("0.3.5", "0.3.6")
    .replaceAll("0.3.4", "0.3.5")
    .replace("Motion studies &nbsp;", "In-app transitions &nbsp;")
    .replace(
      /Zero marks[\s\S]*?offline\./,
      "Zero marks the estimated source cue, web activation and first Android response. Step through the Pane captures in 40 ms increments. The original plays on YouTube and seeking is approximate. Adjust the offset for the source or select Pane only to play offline. Empty lanes have no matching capture.",
    );
  fs.writeFileSync(out + "/Review.html", template);
  const runs = new Map();
  for (const { id } of catalog) {
    const frames = {};
    if (id !== "music-3" && id !== "music-4") {
      const before = read("inside-base", id),
        after = read("inside", id);
      if (before.action !== after.action)
        throw Error("Mismatched action: " + id);
      [frames.before, frames.web] = await Promise.all([
        shrink(before.items),
        shrink(after.items),
      ]);
    }
    if (native[id]) {
      const [run, start] = native[id];
      if (!runs.has(run)) runs.set(run, read("android", "run" + run).items);
      const list = runs.get(run).map(([t, frame]) => [t - start, frame]);
      const first = list.findLast(([t]) => t <= -120) || list[0];
      frames.android = [
        first,
        ...list.filter(([t]) => t > first[0] && t <= 1050),
      ];
    }
    if (!Object.keys(frames).length) throw Error("Missing study: " + id);
    fs.writeFileSync(
      out + "/frames/" + id + ".js",
      "receive(" + JSON.stringify(id) + "," + JSON.stringify(frames) + ")",
    );
  }
  fs.writeFileSync(
    out + "/index.js",
    "const catalog=" + JSON.stringify(catalog),
  );
  console.log(
    catalog.length,
    "studies,",
    catalog.filter((x) => x.video).length,
    "video cues,",
    Object.keys(native).length,
    "native clips",
  );
}
build().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
