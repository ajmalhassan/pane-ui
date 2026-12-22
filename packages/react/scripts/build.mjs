import {
  copyFile,
  mkdir,
  readFile,
  readdir,
  writeFile,
} from "node:fs/promises";
import { writeApiManifest } from "../../../scripts/generate-api.mjs";
for (const name of await readdir(new URL("../src/", import.meta.url))) {
  if (name.endsWith(".css"))
    await copyFile(
      new URL(`../src/${name}`, import.meta.url),
      new URL(`../dist/${name}`, import.meta.url),
    );
}
writeApiManifest();

// Browser bundlers discard RSC directives and warn for each one. Give them
// plain ESM, keeping the client boundaries in the server graph. Both graphs
// must share component identities, especially contexts and hooks.
const dist = new URL("../dist/", import.meta.url);
const browser = new URL("browser/", dist);
await mkdir(browser, { recursive: true });
const boundary = /^["']use client["'];\s*/;
const clients = [];
for (const name of await readdir(dist)) {
  if (!name.endsWith(".js")) continue;
  const source = await readFile(new URL(name, dist), "utf8");
  await writeFile(new URL(name, browser), source.replace(boundary, ""));
  if (boundary.test(source)) clients.push(name);
  else if (!source.includes('from "./')) {
    // Leaf modules (e.g. glyph data) have no client imports to preserve.
    await writeFile(
      new URL(name, dist),
      `export * from "./browser/${name}";\n`,
    );
  }
}
for (const name of clients) {
  // Server Components require explicit named exports at client boundaries.
  const names = Object.keys(await import(new URL(name, browser).href));
  await writeFile(
    new URL(name, dist),
    `"use client";\nexport { ${names.join(", ")} } from "./browser/${name}";\n`,
  );
}
