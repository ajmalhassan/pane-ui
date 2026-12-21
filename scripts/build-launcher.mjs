import { build } from "esbuild";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
process.chdir(root);
const out = resolve("quality-results/launcher");
mkdirSync(out, { recursive: true });
const read = (file) => readFileSync(file, "utf8");
async function page() {
  const { outputFiles } = await build({
    entryPoints: ["examples/shared/launcher/standalone.tsx"],
    bundle: true,
    write: false,
    outfile: "app.js",
    platform: "browser",
    format: "iife",
    target: "es2022",
    jsx: "automatic",
    define: {
      __PANE_IMAGES__: JSON.stringify(
        Object.fromEntries(
          [
            "coast.webp",
            "football.png",
            ...Array.from({ length: 9 }, (_, i) => `contact-${i}.webp`),
          ].map((file) => [
            file,
            `data:image/${file.split(".").pop()};base64,${readFileSync(join("public/images/start", file)).toString("base64")}`,
          ]),
        ),
      ),
      "process.env.NODE_ENV": '"production"',
    },
    minify: true,
    legalComments: "inline",
  });
  const js = outputFiles
    .find((f) => f.path.endsWith(".js"))
    .text.replace(/<\/script/gi, "<\\/script");
  const css = outputFiles.find((f) => f.path.endsWith(".css")).text;
  const digest = createHash("sha256").update(js).digest("base64");
  const licenses = [
    "LICENSE",
    "public/images/start/README.md",
    "packages/react/LICENSE-phosphor.txt",
    "node_modules/react/LICENSE",
    "node_modules/react-dom/LICENSE",
    "node_modules/scheduler/LICENSE",
  ]
    .map(read)
    .join("\n")
    .replaceAll("--", "- -");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${digest}'; style-src 'unsafe-inline'; img-src data:; media-src blob:; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Pane Home</title><style>${css} body{margin:0;background:black;color-scheme:dark}*{box-sizing:border-box}</style></head>
<body><div id="root"></div><script>${js}</script><!--${licenses}--></body></html>`;
}
writeFileSync(join(out, "Pane-Launcher.html"), await page());
