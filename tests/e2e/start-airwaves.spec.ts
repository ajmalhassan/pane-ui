import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("Airwaves keeps the board anchored through exit and restores keyboard focus", async ({
  page,
}) => {
  await page.goto("/airwaves");
  const board = page.locator(".wp-board");
  await expect(board).toHaveAttribute("data-state", "entered");
  const title = page.getByRole("heading", { name: "cedar rain" });
  const open = page.getByRole("button", { name: "cedar rain" });
  // Hold one tile until the title has finished leaving. Compare layout
  // coordinates so the perspective transform doesn't skew the measurement.
  const top = await board.evaluate((node) => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (keyframes, options) {
      const result = animate.call(this, keyframes, options);
      if (this.classList.contains("wp-tile-sequence-item")) {
        result.pause();
        Element.prototype.animate = animate;
      }
      return result;
    };
    return node.getBoundingClientRect().top;
  });
  await open.press("Enter");
  await expect(
    page.locator(".wp-transition[data-preset=turnstile]"),
  ).toHaveAttribute("data-state", "exited");
  await expect(board).toHaveAttribute("inert", "");
  expect(
    await board.evaluate((el) => el.getBoundingClientRect().top),
  ).toBeCloseTo(top, 0);
  await board.evaluate((el) =>
    el.getAnimations({ subtree: true }).forEach((a) => a.finish()),
  );
  await expect(title).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(open).toBeFocused();
  await page.goForward();
  await expect(title).toBeFocused();
  await page.getByRole("button", { name: "Back to airwaves" }).click();
  await expect(open).toBeFocused();
});

test("Airwaves mixes persist, including across browser Back and a deep link", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/airwaves");
  await page.getByRole("button", { name: "night train" }).click();
  await expect(page).toHaveURL(/#airwaves\/train$/);
  const tracks = page.getByRole("slider", { name: "tracks" });
  await tracks.press("Home");
  await expect(tracks).toHaveAttribute("aria-valuetext", "0%");
  await page.getByRole("button", { name: "Favorite", exact: true }).click();
  await page.reload();
  await expect(tracks).toHaveValue("0");
  await expect(
    page.getByRole("button", { name: "Favorite", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Reset mix" }).click();
  await expect(tracks).toHaveValue("44");
  const issues = (
    await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze()
  ).violations;
  expect(issues.map((i) => i.id)).toEqual([]);
  await page.goBack();
  await expect(page.getByRole("button", { name: /night train/ })).toBeFocused();
  await page.getByRole("button", { name: "favorites, 1" }).click();
  await expect(
    page.getByRole("button", { name: "Play night train" }),
  ).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => document.getAnimations().length))
    .toBe(0);
});

test("Airwaves starts on demand, reacts to real audio and sleeps at the deadline", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/airwaves");
  const button = page.getByRole("button", { name: "Play pacific dusk" });
  await expect(button).toBeVisible();
  const bar = page.locator(".wp-board-art rect").first();
  await expect(bar).not.toHaveAttribute("transform");
  await button.click();
  const pause = page.getByRole("button", { name: "Pause pacific dusk" });
  await expect(pause).toBeVisible();
  await expect(bar).toHaveAttribute("transform", /scale/);
  const sample = await bar.getAttribute("transform");
  await expect.poll(() => bar.getAttribute("transform")).not.toBe(sample);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(bar).not.toHaveAttribute("transform");
  await page.getByRole("button", { name: "sleep timer" }).click();
  await page.getByRole("button", { name: "5 minutes", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.clock.fastForward("04:55");
  await expect(pause).toBeVisible();
  await page.clock.fastForward("00:06");
  await expect(button).toBeVisible();
  await expect(
    page.getByRole("button", { name: "sleep timer", exact: true }),
  ).toBeVisible();
});

test("Airwaves survives blocked storage and unavailable audio", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "AudioContext", { value: undefined });
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error("blocked");
      },
    });
  });
  await page.goto("/airwaves");
  await page.getByRole("button", { name: "Play pacific dusk" }).click();
  await expect(page.getByText(/Audio couldn’t start/)).toBeVisible();
  await expect(page.getByText(/Favorites and levels/)).toBeVisible();
  await page.getByRole("button", { name: "low orbit" }).click();
  await page.getByRole("button", { name: "Favorite", exact: true }).click();
  await page.getByRole("button", { name: "Back to airwaves" }).click();
  await expect(
    page.getByRole("button", { name: "favorites, 1" }),
  ).toBeVisible();
});

test("Airwaves count preserves the glyph center and labels follow text scaling", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/airwaves");
  await page.getByRole("button", { name: "cedar rain" }).click();
  await page.getByRole("button", { name: "Favorite", exact: true }).click();
  await page.getByRole("button", { name: "Back to airwaves" }).click();
  const tile = page.getByRole("button", { name: "favorites, 1" });
  await expect(tile).toBeVisible();
  const delta = await tile.evaluate((node) => {
    const box = node.getBoundingClientRect();
    const svg = node.querySelector("svg")!.getBoundingClientRect();
    return [
      svg.left + svg.width / 2 - box.left - box.width / 2,
      svg.top + svg.height / 2 - box.top - box.height / 2,
    ];
  });
  expect(Math.max(...delta.map(Math.abs))).toBeLessThan(1);
  await expect(tile.locator(".wp-board-label")).toHaveCSS("font-size", "14px");
  await page.addStyleTag({ content: "html{font-size:200%!important}" });
  await expect(tile.locator(".wp-board-label")).toHaveCSS("font-size", "28px");
  expect(
    await tile.evaluate((node) => {
      const symbol = node.querySelector("svg")!.getBoundingClientRect();
      return (
        symbol.top >=
          node.querySelector(".wp-board-badge")!.getBoundingClientRect()
            .bottom &&
        symbol.bottom <=
          node.querySelector(".wp-board-label")!.getBoundingClientRect().top
      );
    }),
  ).toBe(true);
});

test("TileHub guide runs the reading light and keeps changes on return", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/docs/tile-hub");
  const hub = page.locator('[data-component-preview="tile-hub"]');
  const lamp = hub.getByRole("button", { name: "reading light" });
  await lamp.click();
  await expect(lamp).toHaveAttribute("aria-pressed", "true");
  await hub.getByRole("button", { name: "brightness 65%" }).click();
  await hub.getByRole("slider").press("End");
  await hub.getByRole("button", { name: "Back" }).click();
  await expect(
    hub.getByRole("button", { name: "brightness 100%" }),
  ).toBeFocused();
  await expect(lamp).toHaveAttribute("aria-pressed", "true");
});

test("TileHub retraces each hinge and reverses the wave after a live update", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/airwaves");
  const board = page.locator(".wp-board");
  await expect(board).toHaveAttribute("data-state", "entered");
  const count = await board.locator(".wp-board-tile").count();
  expect(count).toBeGreaterThan(1);

  // Record the actual Web Animations calls after the initial wave. Sampling
  // by wall time can miss the short turns on a busy CI worker.
  const recording = await page.evaluateHandle(() => {
    const tracks: {
      name: string;
      entering: boolean;
      transform: string;
      origin: string;
      delay: number;
    }[] = [];
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      const animation = animate.apply(this, args);
      const [frames] = args;
      const tile = this.matches(".wp-tile-sequence-item")
        ? this.querySelector(".wp-board-label")
        : null;
      const turn = this.matches(".wp-transition[data-preset=turnstile]");
      if (Array.isArray(frames) && (tile || turn)) {
        const entering =
          (tile ? this.closest(".wp-board") : this)?.getAttribute(
            "data-state",
          ) === "entering";
        const hidden = entering ? frames[0] : frames[frames.length - 1];
        tracks.push({
          name: tile
            ? tile.textContent!
            : this.querySelector(".wp-back-button")
              ? "detail"
              : "header",
          entering,
          transform: String(hidden.transform),
          origin: String(hidden.transformOrigin),
          delay: animation.effect!.getTiming().delay ?? 0,
        });
      }
      return animation;
    };
    return tracks;
  });

  const station = page.getByRole("button", { name: /^cedar rain/ });
  await station.click();
  await expect(page.getByRole("heading", { name: "cedar rain" })).toBeFocused();
  await page.getByRole("button", { name: "Favorite", exact: true }).click();
  await page.getByRole("button", { name: "Back to airwaves" }).click();
  await expect(station).toBeFocused();
  await expect(station).toHaveAccessibleName("cedar rain, favorite");
  await expect(
    page.getByRole("button", { name: "favorites, 1" }),
  ).toBeVisible();

  const tracks = await recording.jsonValue();
  await recording.dispose();
  const exits = tracks.filter((t) => !t.entering);
  const entries = tracks.filter((t) => t.entering);
  // One turn per tile, one for the board title and one for the detail.
  expect(exits).toHaveLength(count + 2);
  expect(entries).toHaveLength(count + 2);
  for (const exit of exits) {
    expect(exit.transform).toContain("rotateY(");
    expect(exit.origin).not.toBe("undefined");
    expect(entries.find((t) => t.name === exit.name)).toMatchObject({
      transform: exit.transform,
      origin: exit.origin,
    });
  }
  const wave = (runs: typeof tracks) =>
    runs
      .filter((t) => t.name !== "header" && t.name !== "detail")
      .sort((a, b) => a.delay - b.delay);
  const out = wave(exits);
  const back = wave(entries);
  expect(new Set(out.map((t) => t.delay)).size).toBe(count);
  expect(new Set(back.map((t) => t.delay)).size).toBe(count);
  expect(back.map((t) => t.name)).toEqual(out.map((t) => t.name).reverse());
});
