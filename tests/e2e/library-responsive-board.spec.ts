import { test, expect } from "@playwright/test";
import { buildSync } from "esbuild";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TileBoard } from "../../packages/react/dist/index.js";

// Resolve the public stylesheets' relative imports before loading the
// server-rendered board in a blank document without a base URL.
const css = buildSync({
  entryPoints: [
    "packages/react/dist/styles.css",
    "packages/react/dist/tiles.css",
  ],
  bundle: true,
  outdir: "out",
  write: false,
})
  .outputFiles.map((file) => file.text)
  .join("\n");

test("server-rendered boards resolve maps independently with shared cell sizes", async ({
  page,
}) => {
  const html = renderToStaticMarkup(
    createElement(TileBoard, {
      stackAt: "never",
      joined: true,
      groups: [
        {
          rows: ["a a b"],
          rowsAt: { wide: ["a b"], narrow: ["a", "b"] },
          items: [
            { id: "a", content: "A" },
            { id: "b", content: "B" },
          ],
        },
        {
          rows: ["c"],
          rowsAt: { medium: ["c c"] },
          items: [{ id: "c", content: "C" }],
        },
      ],
    }),
  );
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.setContent(html);
  await page.addStyleTag({ content: css });
  const board = page.locator(".wp-board-container");
  for (const [width, a, c] of [
    [1081, 2, 1],
    [1080, 1, 1],
    [811, 1, 1],
    [810, 1, 2],
    [541, 1, 2],
    [540, 1, 2],
    [1081, 2, 1],
  ]) {
    await board.evaluate((el, w) => {
      el.style.width = w + "px";
    }, width);
    const [first, second, third] = await board
      .locator(".wp-tile-sequence-item")
      .evaluateAll((els) =>
        els.map((el) => el.getBoundingClientRect().toJSON()),
      );
    const gap = width <= 540 ? 8 : 10;
    const columns = a + c + (width <= 540 ? 0 : 1);
    const cell = (width - (columns - 1) * gap) / columns;
    expect(Math.abs(first.width - (a * cell + (a - 1) * gap))).toBeLessThan(1);
    expect(Math.abs(second.width - cell)).toBeLessThan(1);
    expect(Math.abs(third.height - cell)).toBeLessThan(1);
    expect(Math.abs(third.right - first.left - width)).toBeLessThan(1);
    expect(second.top > first.top).toBe(width <= 540);
  }
});
