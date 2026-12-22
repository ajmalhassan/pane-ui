import { expect, test } from "@playwright/test";

test("Back reverses the displayed board before the departure has finished", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const board = page.locator("#board .wp-tile-sequence");
  await expect(board).toHaveAttribute("data-state", "entered");
  // Phone tiles stay opaque through the turn and cut at the very end.
  // Freeze the unselected tiles mid-turn while the tapped tile holds.
  const music = page.getByRole("link", { name: "Open music", exact: true });
  await music.scrollIntoViewIfNeeded();
  await board.evaluate(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      const a = animate.apply(this, args);
      if (this.matches("#board .wp-tile-sequence-item")) {
        a.pause();
        a.currentTime =
          this.closest(".wp-tile-sequence")?.getAttribute("data-state") ===
          "exiting"
            ? this.querySelector("[data-tile=music]")
              ? 0
              : (a.effect!.getTiming().delay ?? 0) + 96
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
  const initial = await frames();
  await music.click();
  await expect(board).toHaveAttribute("data-state", "exiting");
  const out = await frames();
  expect(out.every(([opacity]) => opacity === 1)).toBe(true);
  expect(out.some((frame, i) => Math.abs(frame[1] - initial[i][1]) > 1)).toBe(
    true,
  );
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
  await expect(page.locator("#board .wp-tile-sequence")).toHaveAttribute(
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
      if (this.parentElement === node && this.hasAttribute("data-phone-part")) {
        a.pause();
        const timing = a.effect!.getTiming();
        a.currentTime =
          node.getAttribute("data-state") === "exiting"
            ? (timing.delay ?? 0) + Number(timing.duration) * 0.75
            : 0;
      }
      return a;
    };
    return node.firstElementChild;
  });
  const sample = () =>
    app.locator('[data-phone-part="title"]').evaluate((node) => {
      const { x, y, width, height } = node.getBoundingClientRect();
      return [x, y, width, height, Number(getComputedStyle(node).opacity)];
    });
  const resting = await sample();
  await page.goBack();
  await expect(app).toHaveAttribute("data-state", "exiting");
  const exit = await sample();
  expect(Math.abs(exit[2] - resting[2])).toBeGreaterThan(1);
  await page.goForward();
  await expect(app).toHaveAttribute("data-state", "entering");
  const entry = await sample();
  for (const [i, value] of exit.entries())
    expect(Math.abs(value - entry[i])).toBeLessThan(i === 4 ? 0.005 : 1);
  expect(await original.evaluate((el) => el?.isConnected)).toBe(true);
  await original.dispose();
  await app.evaluate((node) =>
    node.getAnimations({ subtree: true }).forEach((a) => a.finish()),
  );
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
  await expect(page.locator("#board .wp-tile-sequence")).toHaveAttribute(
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

test("The hero, playground and launcher share the phone wave and playback speed", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const launcher = page.getByRole("group", { name: "Launcher motion" });
  const board = page.getByRole("group", { name: "Web tile motion" });
  const rate = { name: "0.25× speed" };
  await launcher.getByRole("button", rate).click();
  await expect(board.getByRole("button", rate)).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const pickup = await page.evaluate(() =>
    [
      "nav[aria-label='Explore Pane UI'] a",
      ".wp-launch-tile",
      "#board .wp-board-tile",
    ].map((selector) => {
      const tile = document.querySelector(selector)!;
      return getComputedStyle(tile).transitionDuration.split(",")[0];
    }),
  );
  expect(pickup).toEqual(["0.68s", "0.68s", "0.68s"]);
  for (const [selector, name] of [
    ['nav[aria-label="Explore Pane UI"]', "Tile playground"],
    ["#board", "Open people"],
  ]) {
    const wave = page.locator(selector + " .wp-tile-sequence[data-mode=start]");
    // A reversal intentionally skips the stagger. Measure a fresh departure.
    await expect(wave).toHaveAttribute("data-state", "entered");
    const tile = wave.getByRole("link", { name, exact: true });
    await tile.click();
    await expect(wave).toHaveAttribute("data-state", "exiting");
    const turns = await wave.evaluate((el) =>
      Array.from(el.querySelectorAll(".wp-tile-sequence-item"), (item) => {
        const [a] = item.getAnimations();
        const timing = a.effect!.getTiming();
        return {
          name:
            item.querySelector("a")!.getAttribute("aria-label") ??
            item.textContent,
          delay: timing.delay ?? 0,
          duration: timing.duration,
          rate: a.playbackRate,
        };
      }),
    );
    expect(turns.every((t) => t.duration === 128 && t.rate === 0.25)).toBe(
      true,
    );
    const held = turns.find((t) => t.name?.trim() === name)!;
    const last = Math.max(
      ...turns.filter((t) => t !== held).map((t) => t.delay),
    );
    expect(held.delay - last).toBeCloseTo(150, 1);
    await wave.evaluate((el) =>
      el
        .getAnimations({ subtree: true })
        .filter((a) =>
          (a.effect as KeyframeEffect).target?.matches(
            ".wp-tile-sequence-item",
          ),
        )
        .forEach((a) => a.finish()),
    );
    if (selector !== "#board") await expect(page).toHaveURL(/#board$/);
  }
  const app = page.locator("main > [data-phone-page]");
  await expect(app).toHaveAttribute("data-state", "entering");
  const tracks = await app.evaluate((el) =>
    el
      .getAnimations({ subtree: true })
      .map((a) => a.effect!.getTiming().duration),
  );
  expect(tracks).toEqual(expect.arrayContaining([460 * 4, 950 * 4]));
  await app.evaluate((el) =>
    el
      .getAnimations({ subtree: true })
      .filter((a) => a.effect!.getTiming().iterations === 1)
      .forEach((a) => a.finish()),
  );
  await page.getByRole("button", { name: "Back to board" }).click();
  const wave = page.locator("#board .wp-tile-sequence");
  await expect(wave).toHaveAttribute("data-state", "entering");
  expect(
    await wave.evaluate((el) =>
      el
        .querySelector(".wp-tile-sequence-item")!
        .getAnimations()
        .map((a) => [a.playbackRate, a.effect!.getTiming().duration]),
    ),
  ).toEqual([[0.25, 300]]);
  await board.getByRole("button", { name: "Turn off motion" }).click();
  await expect(
    launcher.getByRole("button", { name: "Turn off motion" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(wave).toHaveAttribute("data-state", "entered");
  expect(
    await wave.evaluate((el) => el.getAnimations({ subtree: true }).length),
  ).toBe(0);
});

test("Phone scroll surfaces keep their usable width during navigation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 720 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/phone/launcher");
  // Give classic scrollbars a measurable width even on overlay-scrollbar hosts.
  await page.addStyleTag({
    content: "::-webkit-scrollbar { width: 17px; height: 17px; }",
  });
  const phone = page.locator(".wp-phone-frame");
  await phone.getByRole("button", { name: "Open people", exact: true }).click();
  const people = phone.getByRole("heading", { name: "people", exact: true });
  await expect(people).toBeVisible();
  const widths = await phone.evaluate(async (frame) => {
    const measurements = [];
    for (let i = 0; i < 12; i++) {
      await new Promise(requestAnimationFrame);
      const layers = frame.querySelectorAll<HTMLElement>(
        "[data-phone-current],.wp-phone-scroll,.wp-phone-screen",
      );
      for (const el of layers) {
        if (!el.offsetWidth) continue;
        const style = getComputedStyle(el);
        measurements.push({
          gutter: el.offsetWidth - el.clientWidth,
          bar: style.scrollbarWidth,
        });
      }
    }
    return measurements;
  });
  expect(widths.length).toBeGreaterThan(0);
  expect(widths.every((x) => x.gutter === 0 && x.bar === "none")).toBe(true);
  await phone.getByRole("button", { name: "Back", exact: true }).click();
  await phone.getByRole("button", { name: "All apps", exact: true }).click();
  const list = phone.locator('[data-pane="apps"]');
  await expect(phone.getByRole("searchbox")).toBeVisible();
  const scrolled = await list.evaluate((el: HTMLElement) => {
    el.scrollTop = 150;
    return {
      top: el.scrollTop,
      gutter: el.offsetWidth - el.clientWidth,
      bar: getComputedStyle(el).scrollbarWidth,
    };
  });
  expect(scrolled.top).toBeGreaterThan(0);
  expect(scrolled.gutter).toBe(0);
  expect(scrolled.bar).toBe("none");
});

test("Homepage tiles complete navigation and restore the wave after browser Back", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Explore Pane UI" });
  const home = page.url();
  const wave = nav.locator(".wp-tile-sequence");
  await expect(wave).toHaveAttribute("data-state", "entered");
  for (const href of ["#setup", "/examples", "/library"]) {
    await nav.locator('a[href="' + href + '"]').click();
    await page.waitForURL(new URL(href, home).href);
    await page.goBack();
    await expect(page).toHaveURL(home);
    await expect(wave).toHaveAttribute("data-state", "entered");
    await expect(nav.getByRole("link")).toHaveCount(4);
  }
});
