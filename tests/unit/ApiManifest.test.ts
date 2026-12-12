import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import ts from "typescript";
import { expect, it } from "vitest";
import * as publicApi from "@pane-ui/react";

const packageDir = resolve("packages/react");
const pkg = JSON.parse(
  readFileSync(resolve(packageDir, "package.json"), "utf8"),
);
const json = readFileSync(
  resolve(packageDir, pkg.exports["./api.json"]),
  "utf8",
);
const manifest = JSON.parse(json);

it("covers the declaration exports and the actual runtime API", () => {
  const entry = resolve(packageDir, pkg.types);
  const program = ts.createProgram([entry], {
    module: ts.ModuleKind.NodeNext,
    skipLibCheck: true,
    types: [],
  });
  const checker = program.getTypeChecker();
  const declaration = checker.getSymbolAtLocation(
    program.getSourceFile(entry)!,
  );
  expect(declaration).toBeDefined();

  expect(Object.keys(manifest.exports)).toEqual(
    checker
      .getExportsOfModule(declaration!)
      .map(({ name }) => name)
      .sort(),
  );
  expect(
    Object.keys(manifest.exports).filter(
      (name) => manifest.exports[name].kind !== "type",
    ),
  ).toEqual(Object.keys(publicApi).sort());
  expect(manifest.exports).not.toHaveProperty("usePressTilt");
  expect(manifest.exports).not.toHaveProperty("gestureTarget");
});

it("identifies React components, inherited props, functions and type exports", () => {
  const api = manifest.exports;
  expect(manifest.themeDefaults).toMatchObject({
    "--wp-display-weight": "300",
    "--wp-state-duration": "160ms",
    "--wp-space-normal": "1rem",
    "--wp-font": expect.stringContaining("Segoe UI"),
    "--wp-surface": "#25272c",
  });
  for (const [name, duration] of [
    ["ViewTransition", "420"],
    ["Reflow", "240"],
  ]) {
    expect(api[name]).toMatchObject({
      kind: "component",
      client: true,
      ref: "HTMLDivElement",
      props: expect.arrayContaining([
        expect.objectContaining({ name: "duration", default: duration }),
      ]),
    });
  }
  for (const name of [
    "BackLink",
    "ButtonLink",
    "TileLink",
    "BoardLink",
    "AppBarLink",
  ]) {
    expect(api[name]).toMatchObject({
      ref: "HTMLAnchorElement",
      props: expect.arrayContaining([
        expect.objectContaining({ name: "as", required: false }),
      ]),
    });
  }
  expect(api.RadioGroup.props).toContainEqual(
    expect.objectContaining({ name: "inputRef", required: false }),
  );
  expect(api.List.props).toContainEqual(
    expect.objectContaining({ name: "density", required: false }),
  );
  expect(api.ViewTransition.props).toContainEqual(
    expect.objectContaining({ name: "viewKey", required: true }),
  );
  expect(api.ViewTransition.props).toContainEqual(
    expect.objectContaining({ name: "onSettled", required: false }),
  );
  expect(api.Transition.props).toContainEqual(
    expect.objectContaining({ name: "appear", default: "false" }),
  );
  expect(api.PageHeader).toMatchObject({
    kind: "component",
    props: expect.arrayContaining([
      expect.objectContaining({ name: "heading", required: true }),
      expect.objectContaining({ name: "level", default: "1" }),
    ]),
  });
  expect(api.TileBoard).toMatchObject({
    kind: "component",
    client: true,
    propsType: "TileBoardProps",
    ref: "HTMLDivElement",
    nativeProps: { inheritedFrom: expect.arrayContaining(["HTMLAttributes"]) },
  });
  expect(api.TileBoard.props).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        name: "groups",
        type: "readonly TileBoardGroup[]",
        required: true,
      }),
      expect.objectContaining({
        name: "direction",
        required: false,
        inheritedFrom: "TileSequenceProps",
      }),
    ]),
  );
  expect(api.TileBoard.props).not.toEqual(
    expect.arrayContaining([expect.objectContaining({ name: "onClick" })]),
  );
  expect(api.FlipArtwork).toMatchObject({
    kind: "component",
    propsType: "FlipArtworkProps",
  });
  expect(api.ProgressDots.propVariants).toEqual(
    expect.arrayContaining([
      expect.arrayContaining([
        expect.objectContaining({ name: "label", required: true }),
      ]),
      expect.arrayContaining([
        expect.objectContaining({
          name: "label",
          type: "never",
          required: false,
        }),
      ]),
    ]),
  );
  expect(api.applyTileEdit).toMatchObject({
    kind: "function",
    client: false,
    signatures: [
      "(layout: TileLayout, action: TileEditAction, tiles: readonly TileEditorTile[]): TileLayout",
    ],
  });
  expect(api.useTileNavigation).toMatchObject({
    kind: "function",
    client: true,
  });
  expect(api.TileLayout).toMatchObject({
    kind: "type",
    declaration: "export type TileLayout = readonly TileLayoutItem[];",
  });
});

it("uses the package metadata and can reproduce the published manifest byte for byte", () => {
  expect(manifest).toMatchObject({
    schemaVersion: 1,
    package: pkg.name,
    version: pkg.version,
    styles: Object.keys(pkg.exports)
      .filter((name) => name.endsWith(".css"))
      .sort()
      .map((name) => `${pkg.name}/${name.slice(2)}`),
  });
  expect(json).toBe(
    execFileSync(process.execPath, ["scripts/generate-api.mjs", "--stdout"], {
      encoding: "utf8",
    }),
  );
  expect(json).not.toContain(packageDir);
});
