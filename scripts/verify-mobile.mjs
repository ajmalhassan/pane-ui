// Exercise exactly what a mobile consumer receives, with no workspace symlinks.
import { execFileSync } from "node:child_process";
import { readdirSync, mkdirSync, readFileSync, lstatSync } from "node:fs";
import { resolve } from "node:path";

const library = resolve("packages/react-native");
const example = resolve("examples/expo");
const output = resolve("quality-results/mobile");
mkdirSync(output, { recursive: true });

function npm(cwd, ...args) {
  execFileSync("npm", args, { cwd, stdio: "inherit" });
}
npm(library, "pack", "--pack-destination", output);
const { version } = JSON.parse(
  readFileSync(resolve(library, "package.json"), "utf8"),
);
const tarball = resolve(output, `pane-ui-react-native-${version}.tgz`);
npm(example, "install", "--no-save", "--no-audit", "--no-fund", tarball);
// A local tarball install can skip the example’s postinstall. Re-copy any
// edits to shared models before typechecking, exporting or building Home.
execFileSync(process.execPath, ["assets.mjs"], {
  cwd: example,
  stdio: "inherit",
});
const installed = resolve(example, "node_modules/@pane-ui/react-native");
if (lstatSync(installed).isSymbolicLink())
  throw new Error("Expected an installed package, found a link.");
for (const file of readdirSync(resolve(installed, "dist"))) {
  if (
    file.endsWith(".generated.js") &&
    /^["']use client["'];/.test(
      readFileSync(resolve(installed, "dist", file), "utf8"),
    )
  )
    throw Error(
      "Unexpected server component directive in native module " + file,
    );
}
if (process.argv.includes("--install-only")) process.exit(0);
npm(example, "run", "typecheck");
npm(example, "test");
npm(example, "run", "bundle");
