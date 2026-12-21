// Serve only the four study files. Range requests allow precise video scrubbing.
import { createServer } from "node:http";
import { createReadStream, copyFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
const dir = resolve("quality-results/rearrange/study");
copyFileSync(resolve("scripts/phone-study/drag.html"), dir + "/index.html");
createServer((req, res) => {
  const name = req.url === "/" ? "/index.html" : req.url;
  if (
    !["/index.html", "/metro.mp4", "/react.mp4", "/android.mp4"].includes(name)
  ) {
    res.writeHead(404).end();
    return;
  }
  const file = dir + name;
  const size = statSync(file).size;
  const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? "");
  const start = range ? Number(range[1]) : 0;
  const end = range?.[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
  if (start > end) {
    res.writeHead(416, { "Content-Range": "bytes */" + size }).end();
    return;
  }
  res.writeHead(range ? 206 : 200, {
    "Content-Type": file.endsWith(".html")
      ? "text/html; charset=utf-8"
      : "video/mp4",
    "Accept-Ranges": "bytes",
    "Content-Length": end - start + 1,
    ...(range
      ? { "Content-Range": "bytes " + start + "-" + end + "/" + size }
      : {}),
  });
  createReadStream(file, { start, end }).pipe(res);
}).listen(3114, "127.0.0.1");
