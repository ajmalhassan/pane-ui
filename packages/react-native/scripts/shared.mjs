// Consume the web theme at build time only. Fail loudly on incompatible CSS changes.
import { copyFile, readFile, writeFile } from "node:fs/promises";
import postcss from "postcss";

const css = postcss.parse(
  await readFile(
    new URL("../../react/src/styles.css", import.meta.url),
    "utf8",
  ),
);
function tokens(selector) {
  const rule = css.nodes.find(
    (node) =>
      node.type === "rule" && node.selector === `:where(.wp-theme${selector})`,
  );
  if (!rule) throw new Error("Missing theme rule " + selector);
  return (key, unit = "") => {
    const value = rule.nodes.find((node) => node.prop === "--wp-" + key)?.value;
    if (!unit && /^#[0-9a-f]{6}$/i.test(value)) return value;
    if (unit && value?.endsWith(unit)) {
      const amount = Number(value.slice(0, -unit.length));
      if (Number.isFinite(amount)) return amount;
    }
    throw new Error("Unexpected theme token " + key + " in " + selector);
  };
}
const dark = tokens("");
const light = tokens('[data-mode="light"]');
function palette(get) {
  return {
    background: get("background"),
    foreground: get("foreground"),
    muted: get("muted"),
    surface: get("surface"),
    border: get("border"),
    error: get("error-text"),
  };
}
const accents = { blue: dark };
css.walkRules((rule) => {
  const name = rule.selector.match(
    /^:where\(\.wp-theme\[data-accent="([a-z]+)"\]\)$/,
  )?.[1];
  if (name) accents[name] = tokens(`[data-accent="${name}"]`);
});
const theme = {
  dark: palette(dark),
  light: palette(light),
  onAccent: dark("on-accent"),
  accents: Object.fromEntries(
    Object.entries(accents).map(([key, get]) => [
      key,
      { fill: get("accent"), text: get("accent-text") },
    ]),
  ),
  spacing: Object.fromEntries(
    ["tight", "normal", "loose"].map((key) => [
      key,
      dark("space-" + key, "rem") * 16,
    ]),
  ),
  labelInline: dark("tile-label-inset-inline", "px"),
  labelBottom: dark("tile-label-inset-bottom", "px"),
  stateDuration: dark("state-duration", "ms"),
  displaySpacing: dark("display-spacing", "em"),
};
await writeFile(
  new URL("../src/tokens.generated.ts", import.meta.url),
  "export const tokens = " + JSON.stringify(theme, null, 2) + " as const;\n",
);

// The placement and edit reducer have no DOM dependencies. Compile the same
// implementation into both packages while keeping their runtimes independent.
for (const name of [
  "TileEditor",
  "phoneFlip",
  "startMotion",
  "startWave",
  "tileReveal",
  "phoneMotion",
  "listDetailTracks",
  "detailMotion",
  "galleryTracks",
  "launcherModel",
  "liveTracks",
  "useLauncher",
  "glyphPaths",
  "iconNames",
  "phoneKit",
  "phoneNavigation",
]) {
  const source = new URL(`../../react/src/${name}.ts`, import.meta.url);
  const target = new URL(`../src/${name}.generated.ts`, import.meta.url);
  if (
    name === "detailMotion" ||
    name === "phoneNavigation" ||
    name === "useLauncher" ||
    name === "launcherModel" ||
    name === "iconNames"
  ) {
    const code = await readFile(source, "utf8");
    await writeFile(
      target,
      code
        .replace(/^"use client";\s*/, "")
        .replace(
          /(phoneMotion|detailMotion|listDetailTracks|TileEditor|glyphPaths|phoneNavigation|launcherModel)\.js"/g,
          '$1.generated.js"',
        ),
    );
  } else await copyFile(source, target);
}
