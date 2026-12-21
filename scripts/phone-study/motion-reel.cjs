const fs = require("fs"),
  sharp = require("sharp"),
  { spawn } = require("child_process"),
  { once } = require("events");
const out = "quality-results/launcher/Pane-Home-0.3.4/";
const seq = [
  [
    "messaging-1",
    "messaging   /   open a conversation",
    "Watch the name fold down. The bubble appears before the heading.",
    730,
  ],
  [
    "messaging-2",
    "messaging   /   back to threads",
    "The content drops away. The commands settle after the list returns.",
    775,
  ],
  [
    "people-1",
    "people   /   open a profile",
    "The name travels across the list. The profile rises underneath the arriving title.",
    790,
  ],
  [
    "people-2",
    "people   /   back to contacts",
    "The recording cuts at the return. Pane uses the continuous Messaging return as a guide.",
    840,
  ],
  [
    "phone-3",
    "phone   /   history to speed dial",
    "The tab leads the paragraph. This recording shows only the upper portion of the screen.",
    645,
  ],
  [
    "photos-2",
    "photos   /   grid to picture",
    "Compare the moment the image appears. The Lumia opens a screenshot. Pane opens a landscape photo.",
    750,
  ],
  [
    "photos-3",
    "photos   /   back to the grid",
    "The photo moves down and reveals the grid.",
    780,
  ],
  [
    "apps",
    "start   /   all apps",
    "Watch the edge of the list settle after the arrow is pressed.",
    835,
  ],
];
const ff = spawn(
  "ffmpeg",
  [
    "-v",
    "error",
    "-y",
    "-f",
    "rawvideo",
    "-pixel_format",
    "rgb24",
    "-video_size",
    "1280x800",
    "-framerate",
    "24",
    "-i",
    "-",
    "-an",
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-pix_fmt",
    "yuv420p",
    "-crf",
    "17",
    "-movflags",
    "+faststart",
    out + "Motion-4x-slow.mp4",
  ],
  { stdio: ["pipe", "ignore", "inherit"] },
);
const text = (x, y, sz, t, color = "#f5f6f7") =>
  '<text x="' +
  x +
  '" y="' +
  y +
  '" font-size="' +
  sz +
  '" font-family="Arial, sans-serif" fill="' +
  color +
  '">' +
  t +
  "</text>";
(async () => {
  for (let [id, title, note, end] of seq) {
    let raw = fs.readFileSync(out + "frames/" + id + ".js", "utf8"),
      data = JSON.parse(raw.slice(raw.indexOf("{"), -1)),
      cols = Object.entries(data);
    let names = [
      id.startsWith("people") ? "Nokia People demo" : "Lumia 625",
      "React   0.3.3",
      "React   0.3.4",
      "Android emulator",
    ];
    let labels =
      text(48, 62, 42, title) +
      text(1058, 59, 21, "PANE   /   ¼ SPEED", "#72c7ff") +
      text(48, 752, 21, note, "#ced3d7");
    const left = (i) =>
      Math.round(640 + (i - (cols.length - 1) / 2) * 303 - 137);
    for (let i = 0; i < cols.length; i++)
      labels += text(left(i), 129, 22, names[i], i === 2 ? "#72c7ff" : "white");
    let base = await sharp(
      Buffer.from(
        '<svg width="1280" height="800" xmlns="http://www.w3.org/2000/svg"><rect width="1280" height="800" fill="#101216"/>' +
          labels +
          "</svg>",
      ),
    )
      .flatten()
      .png()
      .toBuffer();
    for (let i = 0; i <= Math.ceil(((end + 120) / 1000) * 96) + 9; i++) {
      let t = Math.min((i * 1000) / 96 - 120, end);
      let results = await Promise.all(
        cols.map(async ([key, items], k) => {
          let fr = items.findLast((a) => a[0] <= t) || items[0],
            width = key === "android" ? 226 : 274;
          if (!fr[2])
            fr[2] = await sharp(Buffer.from(fr[1], "base64"))
              .resize(width, id === "phone-3" ? 162 : 502, {
                fit: id === "phone-3" ? "cover" : "contain",
                position: "top",
              })
              .flatten()
              .png()
              .toBuffer();
          return {
            input: fr[2],
            left: left(k),
            top: id === "phone-3" ? 300 : 152,
          };
        }),
      );
      let frame = await sharp(base)
        .composite(results)
        .removeAlpha()
        .raw()
        .toBuffer();
      if (!ff.stdin.write(frame)) await once(ff.stdin, "drain");
    }
    console.log(id);
  }
  ff.stdin.end();
  const [code] = await once(ff, "close");
  process.exitCode = code;
})();
