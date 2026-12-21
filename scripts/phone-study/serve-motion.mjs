import { createServer } from "node:http";
import { createReadStream, existsSync } from "node:fs";
import { resolve } from "node:path";
const inside = process.argv.includes("--inside");
const references = process.argv.includes("--references");
const base = resolve(
  "quality-results/launcher/Pane-Home-" +
    (inside ? "0.3.6" : references ? "0.3.5" : "0.3.4"),
);
createServer((req, res) => {
  const path = req.url === "/" ? "/Review.html" : req.url;
  if (
    !/^\/(Review\.html|Pane-Launcher\.html|index\.js|frames\/[a-z_0-9-]+\.js)$/.test(
      path,
    ) ||
    !existsSync(base + path)
  ) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, {
    "Content-Type":
      (path.endsWith(".html") ? "text/html" : "text/javascript") +
      "; charset=utf-8",
    "Cache-Control": "no-store",
  });
  createReadStream(base + path).pipe(res);
}).listen(inside ? 3118 : references ? 3117 : 3115, "127.0.0.1");
