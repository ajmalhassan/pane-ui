import { expect, test } from "@playwright/test";

test("Back reverses the displayed board before the departure has finished", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const board = page.locator(".wp-tile-sequence");
  await expect(board).toHaveAttribute("data-state", "entered");
  // Hold a mixed frame with some tiles resting and others in flight.
  await board.evaluate(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      const a = animate.apply(this, args);
      if (this.matches(".wp-tile-sequence-item")) {
        a.pause();
        a.currentTime =
          this.closest(".wp-tile-sequence")?.getAttribute("data-state") ===
          "exiting"
            ? 156
            : 0;
      }
      return a;
    };
  });
  const frames = () =>
    board.evaluate((root) =>
      Array.from(root.querySelectorAll(".wp-tile-sequence-item"), (node) => {
        const style = getComputedStyle(node);
        const { x, y, width, height } = node.getBoundingClientRect();
        return [Number(style.opacity), x, y, width, height];
      }),
    );
  const music = page.getByRole("link", { name: "Open music", exact: true });
  await music.click();
  await expect(board).toHaveAttribute("data-state", "exiting");
  const out = await frames();
  expect(out.some(([opacity]) => opacity > 0 && opacity < 1)).toBe(true);
  await page.goBack();
  await expect(board).toHaveAttribute("data-state", "entering");
  const back = await frames();
  expect(back).toHaveLength(out.length);
  for (const [i, frame] of out.entries()) {
    for (const [j, value] of frame.entries()) {
      expect(Math.abs(back[i][j] - value)).toBeLessThan(j ? 1 : 0.005);
    }
  }
  await board.evaluate((root) =>
    root
      .querySelectorAll(".wp-tile-sequence-item")
      .forEach((node) => node.getAnimations().forEach((a) => a.finish())),
  );
  await expect(music).toBeFocused();
  await expect(board).toHaveAttribute("data-state", "entered");
});

test("a third Pivot selection carries the underline and viewport from the interrupted frame", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/examples/blog");
  const pivot = page.locator("main .wp-pivot");
  await expect(pivot.getByRole("tab").first()).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await pivot.getByRole("tab").first().focus();
  const select = (index: number, ms: number) =>
    pivot.evaluate(
      async (root, [index, ms]) => {
        const tabs = root.querySelectorAll<HTMLButtonElement>("[role=tab]");
        tabs[index].click();
        await new Promise(requestAnimationFrame);
        for (const a of root.getAnimations({ subtree: true })) {
          a.pause();
          a.currentTime = ms;
        }
        const line = root
          .querySelector(".wp-pivot-line")!
          .getBoundingClientRect();
        const list = root.querySelector("[role=tablist]")!;
        return {
          outgoing: root
            .querySelector("[data-leaving]")!
            .getBoundingClientRect().x,
          incoming: root
            .querySelector("[role=tabpanel]:not([hidden]):not([data-leaving])")!
            .getBoundingClientRect().x,
          left: line.left + list.scrollLeft,
          width: line.width,
          height: root.getBoundingClientRect().height,
        };
      },
      [index, ms],
    );
  const first = await select(1, 130);
  const next = await select(2, 0);
  for (const key of [
    "outgoing",
    "incoming",
    "left",
    "width",
    "height",
  ] as const)
    expect.soft(Math.abs(first[key] - next[key]), key).toBeLessThan(2);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(pivot).not.toHaveAttribute("data-sliding", "true");
  await expect(pivot.getByRole("tab", { selected: true })).toHaveText("Design");
});

test("Forward interrupts a detail exit without remounting the screen or losing the hinge", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.locator(".wp-tile-sequence")).toHaveAttribute(
    "data-state",
    "entered",
  );
  await page.getByRole("link", { name: "Open music", exact: true }).click();
  const title = page.getByRole("heading", { name: "music", exact: true });
  await expect(title).toBeFocused();
  const app = page.locator("main > .wp-transition");
  const original = await app.evaluateHandle((node) => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      const a = animate.apply(this, args);
      if (this === node) {
        a.pause();
        a.currentTime = this.getAttribute("data-state") === "exiting" ? 190 : 0;
      }
      return a;
    };
    return node.firstElementChild;
  });
  const sample = () =>
    app.evaluate((node) => {
      const { x, y, width, height } = node.getBoundingClientRect();
      return [x, y, width, height, Number(getComputedStyle(node).opacity)];
    });
  await page.goBack();
  await expect(app).toHaveAttribute("data-state", "exiting");
  const exit = await sample();
  expect(exit[4]).toBeLessThan(1);
  await page.goForward();
  await expect(app).toHaveAttribute("data-state", "entering");
  const entry = await sample();
  for (const [i, value] of exit.entries())
    expect(Math.abs(value - entry[i])).toBeLessThan(i === 4 ? 0.005 : 1);
  expect(await original.evaluate((el) => el?.isConnected)).toBe(true);
  await original.dispose();
  await app.evaluate((node) => node.getAnimations().forEach((a) => a.finish()));
  await expect(title).toBeFocused();
  await expect(app).toHaveAttribute("data-state", "entered");
});

test("replacing a sliding destination preserves the outgoing screen and panel positions", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/examples/pack");
  const select = (name: string, ms: number) =>
    page
      .getByRole("button", { name, exact: true })
      .evaluate(async (el, time) => {
        (el as HTMLElement).click();
        await new Promise(requestAnimationFrame);
        const root = document.querySelector<HTMLElement>(
          "main .wp-views[data-sliding]",
        )!;
        const leaving = root.firstElementChild!;
        const arriving = root.lastElementChild!;
        for (const node of [root, leaving, arriving])
          for (const track of node.getAnimations()) {
            track.pause();
            track.currentTime = time;
          }
        const rect = root.getBoundingClientRect();
        return [
          leaving.getBoundingClientRect().x - rect.x,
          arriving.getBoundingClientRect().x - rect.x,
          rect.height,
        ];
      }, ms);
  const first = await select("Seaside", 130);
  const second = await select("City break", 0);
  expect(first[0]).toBeLessThan(-10);
  for (const [i, value] of first.entries())
    expect(Math.abs(second[i] - value)).toBeLessThan(2);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator("main .wp-views > [data-leaving]")).toHaveCount(0);
  await expect(page.locator("main .wp-views > [data-view]")).toHaveAttribute(
    "data-view",
    "city",
  );
});

test("Photos flips edge-on after 250 ms and lands at 750 ms on both turns", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.locator(".wp-tile-sequence")).toHaveAttribute(
    "data-state",
    "entered",
  );
  const rotor = page
    .getByRole("link", { name: "Open photos", exact: true })
    .locator(".wp-flip-rotor");
  const frames = await rotor.evaluate((el) => {
    const animation = el.getAnimations()[0];
    animation.pause();
    const { duration, delay } = animation.effect!.getTiming();
    return [0.32, 0.76].map((start) =>
      [-10, 125, 250, 500, 750, 1100].map((ms) => {
        animation.currentTime = Number(delay) + Number(duration) * start + ms;
        const m = new DOMMatrix(getComputedStyle(el).transform);
        return (Math.atan2(m.m23, m.m22) * 180) / Math.PI;
      }),
    );
  });
  for (const [turn, samples] of frames.entries()) {
    for (const [i, angle] of [0, 21.62, 90, 173.21, 180, 180].entries()) {
      const delta = ((samples[i] - turn * 180 - angle + 540) % 360) - 180;
      expect(Math.abs(delta)).toBeLessThan(0.5);
    }
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(rotor).toHaveCSS("animation-name", "none");
});
