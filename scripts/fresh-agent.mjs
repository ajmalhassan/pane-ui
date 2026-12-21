import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import {
  candidateIdentity,
  checkReview,
  reviewTemplate,
} from "./agent-review.mjs";

const mode = process.argv[2];
assert(mode === "prepare" || mode === "check", "Expected prepare or check");
const root = resolve(import.meta.dirname, "..");
const read = (path) => readFileSync(join(root, path), "utf8");
const writeJson = (path, value) =>
  writeFileSync(path, JSON.stringify(value, null, 2) + "\n");
const npm = (cwd, ...args) =>
  execFileSync(process.platform === "win32" ? "npm.cmd" : "npm", args, {
    cwd,
    encoding: "utf8",
  });

const trial =
  mode === "prepare" ? mkdtempSync(join(tmpdir(), "pane-agent-")) : undefined;
const app = trial && join(trial, "consumer");
if (app) mkdirSync(app);
// Both npm commands build first. Never invoke publishing hooks while packing.
const [pack] = JSON.parse(
  npm(
    root,
    "pack",
    "./packages/react",
    "--ignore-scripts",
    "--json",
    ...(app ? ["--pack-destination", app] : ["--dry-run"]),
  ),
);
const docs = readdirSync(join(root, "content/docs"))
  .filter((name) => name.endsWith(".mdx"))
  .sort()
  .map((name) => [`docs/${name}`, read(`content/docs/${name}`)]);
docs.push(["agent.md", read("skills/pane-ui/SKILL.md")]);
const candidate = candidateIdentity(pack, docs);
const records = ".superpowers/agent-reviews";
const record = `${records}/${pack.version}.json`;

if (mode === "check") {
  const serialized =
    process.env.PANE_RELEASE_REVIEW ||
    (existsSync(join(root, record)) && read(record));
  assert(
    serialized,
    "Missing release review. Run npm run release:prepare-agent and follow docs/fresh-agent.md.",
  );
  let review;
  try {
    review = JSON.parse(serialized);
  } catch {
    throw new Error("Invalid release review JSON.");
  }
  try {
    checkReview(candidate, review);
  } catch (error) {
    // Avoid printing the submitted record in CI assertion diagnostics.
    throw new Error(error.message);
  }
  console.log(
    `Fresh-agent review matches ${pack.name}@${pack.version} and public docs.`,
  );
} else {
  // Never hand the consumer a workspace link, an existing app or the review rubric.
  const framework = process.argv[3] ?? "vite";
  assert(["vite", "next"].includes(framework), "Choose vite or next");
  const manifest = JSON.parse(read(`examples/${framework}/package.json`));
  manifest.name = "pane-consumer";
  manifest.dependencies[pack.name] = "file:" + pack.filename;
  const config = JSON.parse(read(`examples/${framework}/tsconfig.json`));
  mkdirSync(join(app, "docs"));
  for (const [name, content] of docs) writeFileSync(join(app, name), content);
  if (framework === "next") {
    // A blank project needs no generated storefront artwork or example code.
    manifest.scripts = {
      dev: "next dev",
      build: "next build",
      start: "next start",
      typecheck: "tsc --noEmit",
    };
    mkdirSync(join(app, "app"));
    writeFileSync(
      join(app, "app/layout.tsx"),
      'export default function Layout({children}:{children: React.ReactNode}) {return <html lang="en"><body style={{margin:0,background:"#101114",color:"#fff"}}>{children}</body></html>}\n',
    );
    writeFileSync(
      join(app, "app/page.tsx"),
      "export default function Page(){return null}\n",
    );
  } else {
    config.include = ["src"];
    mkdirSync(join(app, "src"));
    writeFileSync(
      join(app, "index.html"),
      '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>App</title></head><body style="margin:0;background:#101114;color:#fff"><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>',
    );
    writeFileSync(
      join(app, "vite.config.ts"),
      'import react from "@vitejs/plugin-react";\nexport default { plugins: [react()] };\n',
    );
    writeFileSync(
      join(app, "src/main.tsx"),
      'import { createRoot } from "react-dom/client";\ncreateRoot(document.getElementById("root")!).render(null);\n',
    );
  }
  writeJson(join(app, "package.json"), manifest);
  writeJson(join(app, "tsconfig.json"), config);
  npm(
    app,
    "install",
    "--prefer-offline",
    "--ignore-scripts",
    "--no-audit",
    "--no-fund",
  );
  const installed = join(app, "node_modules", pack.name);
  assert(
    !lstatSync(installed).isSymbolicLink(),
    "Expected an installed package",
  );
  const api = JSON.parse(
    readFileSync(join(installed, "dist/api.json"), "utf8"),
  );
  assert.equal(api.version, pack.version);
  npm(app, "run", "build");
  mkdirSync(join(root, records), { recursive: true });
  const draft = join(trial, "review.json");
  writeJson(draft, reviewTemplate(candidate));
  console.log(`Blank project built. Give the fresh agent only ${app}
Maintainer draft: ${draft}
After review, save the completed record to ${record}.
Preparation alone does not pass the release check.`);
}
