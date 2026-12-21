const fs = require("fs"),
  sharp = require("sharp");
// Input folders are private study data. No capture or artwork ships in the SDK.
process.chdir("quality-results/motion");
const out = "../launcher/Pane-Home-0.3.4/";
fs.mkdirSync(out + "frames", { recursive: true });
fs.copyFileSync(__dirname + "/motion.html", out + "Review.html");
// Approximate onset in the emulator recordings, using the source PTS.
const android = {
  "messaging-0": [1, 980],
  "messaging-1": [1, 2645],
  "messaging-2": [1, 4100],
  "people-0": [1, 7160],
  "people-1": [1, 9100],
  "people-2": [1, 10570],
  "phone-0": [1, 13740],
  "phone-1": [3, 1000],
  "phone-2": [3, 2165],
  "phone-3": [3, 3405],
  "photos-0": [2, 8190],
  "photos-1": [2, 10085],
  "photos-2": [2, 11640],
  "photos-3": [2, 13320],
  "photos-4": [2, 14650],
  "calendar-0": [4, 933],
  "calendar-1": [4, 2640],
  "calendar-2": [4, 3957],
  "calendar-3": [4, 5006],
  "calendar-4": [4, 6320],
  "mail-0": [5, 1010],
  "mail-1": [5, 2727],
  "mail-2": [5, 3977],
  "mail-3": [5, 5111],
  "browser-0": [5, 6694],
  "browser-1": [5, 8577],
  "browser-2": [5, 9844],
  "browser-3": [5, 11061],
  "store-0": [5, 12711],
  "music-0": [6, 1010],
  "music-2": [6, 3044],
  "games-0": [6, 4860],
  "games-1": [6, 6478],
  "games-2": [6, 7527],
  "settings-0": [6, 9127],
  "camera-0": [6, 12644],
  "camera-1": [6, 14361],
  "maps-0": [6, 16844],
  "maps-1": [6, 18446],
  "maps-2": [6, 19694],
  "maps-3": [6, 21094],
  "alarms-0": [7, 975],
  "alarms-1": [7, 2726],
  "alarms-2": [7, 4026],
  "alarms-3": [7, 5275],
  "calculator-0": [7, 6892],
  "calculator-1": [7, 8510],
  "calculator-2": [7, 9610],
  "wallet-0": [7, 11275],
  "wallet-1": [7, 12993],
  "wallet-2": [7, 14225],
  "office-0": [7, 15942],
  "office-1": [7, 17675],
  "office-2": [7, 19093],
  "office-3": [7, 20359],
  "notes-0": [7, 21975],
  "notes-1": [7, 23726],
  "notes-2": [7, 25143],
  "notes-3": [7, 26411],
  "data_sense-0": [7, 28026],
  "data_sense-1": [7, 29776],
};
const load = (tag, id) => JSON.parse(fs.readFileSync(tag + "/" + id + ".json"));
(async () => {
  let index = [];
  for (let f of fs
    .readdirSync("after")
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))) {
    if (!/^[a-z_0-9-]+\.json$/.test(f)) continue;
    let id = f.slice(0, -5);
    if (id === "store-2") continue; // Pin already returned home.
    let { name, action, items } = load("after", id),
      prev = load("before", id);
    if (action !== prev.action) throw Error(id);
    let duration = id.endsWith("-0")
      ? 1450
      : action === "Start" || action === "Pin alarms"
        ? 1250
        : 850;
    const has = fs.existsSync("lumia/" + f);
    index.push({
      id,
      app: id === "apps" ? "Start" : name.replace("_", " "),
      label: action
        .replace(/^[@/#]/, "")
        .replace(/^Open /, "Launch ")
        .replace("Launch camera roll", "Camera roll")
        .replace(/^Start$/, "Return to Start"),
      duration,
      has,
      native:
        !!android[id] &&
        fs.existsSync("android/run" + android[id][0] + ".json"),
    });

    const sides = {};
    if (has) sides.lumia = load("lumia", id).items;
    async function shrink(items) {
      let result = [],
        last = -500;
      for (let [t, jpg] of items) {
        if (t > duration || t - last < 15) continue;
        last = t;
        let data = await sharp(Buffer.from(jpg, "base64"))
          .resize(270)
          .jpeg({ quality: 83, mozjpeg: false })
          .toBuffer();
        result.push([t, data.toString("base64")]);
      }
      return result;
    }
    [sides.before, sides.after] = await Promise.all([
      shrink(prev.items),
      shrink(items),
    ]);
    if (
      android[id] &&
      fs.existsSync("android/run" + android[id][0] + ".json")
    ) {
      const [clip, ms] = android[id],
        a = load("android", "run" + clip).items.map(([t, im]) => [t - ms, im]);
      sides.android = [
        a.filter(([t]) => t <= -100).at(-1),
        ...a.filter(([t]) => t > -100 && t <= duration),
      ].filter(Boolean);
    }
    fs.writeFileSync(
      out + "frames/" + id + ".js",
      "receive(" + JSON.stringify(id) + "," + JSON.stringify(sides) + ")",
    );
  }
  fs.writeFileSync(out + "index.js", "const catalog=" + JSON.stringify(index));
  console.log(index.length, index.filter((x) => x.has).length);
})();
