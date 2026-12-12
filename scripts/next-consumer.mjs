// Always use a fresh app directory. Next can reuse a cached module when the
// tarball changes without a package version bump during alpha development.
import { execFileSync, spawn } from "node:child_process";
import { cpSync, lstatSync, mkdtempSync, renameSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const app = mkdtempSync(join(tmpdir(), "pane-next-"));
const npm = (args, cwd = app, stdio = "inherit") =>
  execFileSync("npm", args, { cwd, stdio, encoding: "utf8" });
process.on("exit", () => rmSync(app, { recursive: true, force: true }));
for (const entry of ["app", "art", "package.json", "tsconfig.json"]) {
  cpSync(join(root, "examples/next", entry), join(app, entry), {
    recursive: true,
  });
}
const [{ filename }] = JSON.parse(
  npm(
    ["pack", "--ignore-scripts", "--json", "--pack-destination", app],
    join(root, "packages/react"),
    "pipe",
  ),
);
renameSync(join(app, filename), join(app, "pane-ui-react.tgz"));
npm([
  "install",
  "--prefer-offline",
  "--ignore-scripts",
  "--no-fund",
  "--no-audit",
]);
if (lstatSync(join(app, "node_modules/@pane-ui/react")).isSymbolicLink())
  throw Error("Expected the packed library");
npm(["run", "build"]);
const server = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    "start",
    "--hostname",
    "127.0.0.1",
    "--port",
    process.env.NEXT_CONSUMER_PORT || "4197",
  ],
  { cwd: app, stdio: "inherit" },
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => server.kill(signal));
server.on("exit", (code) => {
  process.exitCode = code ?? 1;
});
