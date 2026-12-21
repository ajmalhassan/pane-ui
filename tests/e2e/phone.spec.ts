import { expect, test } from "@playwright/test";

test("phone opens a hub, returns to Start and restores focus", async ({
  page,
}) => {
  await page.goto("/phone");
  const phone = page.getByRole("region", {
    name: "Interactive Windows Phone demo",
  });
  const settings = phone.getByRole("button", {
    name: "Open Settings",
    exact: true,
  });
  await settings.click();
  await expect(
    phone.getByRole("heading", { name: "settings", exact: true }),
  ).toBeVisible();
  await phone.getByRole("button", { name: "Phone back", exact: true }).click();
  await expect(settings).toBeVisible();
  await expect(settings).toBeFocused();
  await phone.getByRole("button", { name: "Open People", exact: true }).click();
  await expect(
    phone.getByRole("tab", { name: "together", exact: true }),
  ).toBeVisible();
  await phone.getByRole("tab", { name: "together", exact: true }).click();
  await expect(
    phone.getByRole("tab", { name: "together", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await phone.getByRole("button", { name: "Phone Start", exact: true }).click();
  await expect(settings).toBeVisible();
});

test("phone app search, narrow layout and reduced motion work", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/phone");
  const phone = page.getByRole("region", {
    name: "Interactive Windows Phone demo",
  });
  const weather = phone.locator(".wp-live-tile").filter({ hasText: "Weather" });
  const fits = await weather.evaluate((tile) => {
    const bounds = tile.getBoundingClientRect();
    return [
      ...tile.querySelectorAll(
        ".wp-live-footer > span, .wp-live-controls button",
      ),
    ].every((control) => {
      const rect = control.getBoundingClientRect();
      return rect.top >= bounds.top && rect.bottom <= bounds.bottom;
    });
  });
  expect(fits).toBe(true);
  await phone
    .getByRole("button", { name: "Search phone applications", exact: true })
    .click();
  const search = phone.getByRole("textbox", { name: "Search applications" });
  await search.fill("settings");
  await expect(
    phone.getByRole("button", { name: "Settings", exact: true }),
  ).toBeVisible();
  await search.fill("nothing matches this");
  await expect(phone).toContainText(/no apps|no applications|nothing/i);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("whole tile and contact flips have independent motion and a persistent pause", async ({
  page,
}) => {
  await page.goto("/phone");
  const phone = page.getByRole("region", {
    name: "Interactive Windows Phone demo",
  });
  const people = phone.getByRole("button", {
    name: "Open People",
    exact: true,
  });
  const photos = phone.getByRole("button", {
    name: "Open Photos",
    exact: true,
  });
  await expect(people.locator("[data-flip-artwork]")).toHaveCount(6);
  await expect(photos.locator("[data-flip-artwork]")).toHaveCount(1);
  const delays = await people
    .locator("[data-flip-artwork] > .wp-flip-rotor")
    .evaluateAll((nodes) =>
      nodes.map((node) => getComputedStyle(node).animationDelay),
    );
  expect(new Set(delays).size).toBe(6);
  // Sample the actual CSS half-turn rather than waiting through a long idle hold.
  const poses = await photos.evaluate((tile) => {
    const animation = tile
      .getAnimations({ subtree: true })
      .find(
        (a) => "animationName" in a && String(a.animationName).includes("flip"),
      )!;
    animation.pause();
    const target = (animation.effect as KeyframeEffect).target as HTMLElement;
    const delay = Number(animation.effect!.getTiming().delay);
    animation.currentTime = delay + 4200;
    const edge = getComputedStyle(target).transform;
    animation.currentTime = delay + 5000;
    return { edge, back: getComputedStyle(target).transform };
  });
  expect(poses.edge).not.toBe("none");
  expect(poses.edge).not.toBe(poses.back);
  await page.getByRole("button", { name: "Pause tile flips" }).click();
  await expect(
    people.locator("[data-flip-artwork] > .wp-flip-rotor").first(),
  ).toHaveCSS("animation-play-state", "paused");
  await people.click();
  await phone.getByRole("button", { name: "Phone back", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Resume tile flips" }),
  ).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(
    photos.locator("[data-flip-artwork] > .wp-flip-rotor"),
  ).toHaveCSS("animation-name", "none");
});

test("app back retraces its entrance around the same hinge", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/phone");
  await page.evaluate(() => {
    const original = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      const animation = original.apply(this, args);
      if (this.matches("[data-phone-page] [data-phone-part]")) {
        animation.pause();
        animation.currentTime = 30;
      }
      return animation;
    };
  });
  const phone = page.getByRole("region", {
    name: "Interactive Windows Phone demo",
  });
  await phone
    .getByRole("button", { name: "Open Settings", exact: true })
    .click();
  const app = phone.locator('[data-phone-screen="settings"] [data-phone-page]');
  await expect(app).toHaveAttribute("data-state", "entering");
  const entrance = await app
    .locator('[data-phone-part="title"]')
    .evaluate((el) =>
      (el.getAnimations()[0].effect as KeyframeEffect).getKeyframes(),
    );
  await app.evaluate((el) =>
    el.getAnimations({ subtree: true }).forEach((a) => a.finish()),
  );
  await expect(app).toHaveAttribute("data-state", "entered");
  await phone.getByRole("button", { name: "Phone back", exact: true }).click();
  await expect(app).toHaveAttribute("data-state", "exiting");
  const departure = await app
    .locator('[data-phone-part="title"]')
    .evaluate((el) =>
      (el.getAnimations()[0].effect as KeyframeEffect).getKeyframes(),
    );
  for (const key of ["transform", "transformOrigin", "opacity"] as const) {
    expect(departure.at(-1)![key]).toBe(entrance[0][key]);
    expect(departure[0][key]).toBe(entrance.at(-1)![key]);
  }
  await app.evaluate((el) =>
    el.getAnimations({ subtree: true }).forEach((a) => a.finish()),
  );
  await expect(
    phone.getByRole("button", { name: "Open Settings", exact: true }),
  ).toBeFocused();
});

test("Start follows a drag into All apps, remembers a search through launch, then returns", async ({
  page,
}) => {
  await page.goto("/phone");
  const pager = page.locator("[data-start-pager]");
  await expect(pager).toBeVisible({ timeout: 4000 });
  await pager.scrollIntoViewIfNeeded();
  const { x, y, width } = (await pager.boundingBox())!;
  const drag = async (from: number, to: number) => {
    await page.mouse.move(x + from * width, y + 100);
    await page.mouse.down();
    await page.mouse.move(x + to * width, y + 100, { steps: 6 });
  };
  await drag(0.78, 0.38);
  const tiles = pager.locator('[data-pane="start"]');
  expect((await tiles.boundingBox())!.x).toBeCloseTo(x - width * 0.4, 0);
  await page.mouse.up();
  const search = page.getByRole("textbox", { name: "Search applications" });
  await search.fill("sett");
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "settings", exact: true }),
  ).toBeVisible();
  const back = page.getByRole("button", { name: "Phone back" });
  await back.click();
  await expect(search).toHaveValue("sett");
  await expect(
    page.getByRole("button", { name: "Settings", exact: true }),
  ).toBeFocused();
  await back.click();
  await expect(
    page.getByRole("button", { name: "Open People", exact: true }),
  ).toBeVisible();
  await expect(search).toHaveCount(0);
});

test("the All apps arrow follows the Lumia settle and reveals the list at the reference landmarks", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/phone");
  const pager = page.locator("[data-start-pager]");
  await pager.getByRole("button", { name: "all apps", exact: true }).click();
  const offsets = await pager.evaluate((root) => {
    const strip = root.firstElementChild!;
    const anim = strip.getAnimations()[0];
    anim.pause();
    return [100, 200, 300, 500, 750].map((t) => {
      anim.currentTime = t;
      return (
        -new DOMMatrix(getComputedStyle(strip).transform).m41 /
        root.getBoundingClientRect().width
      );
    });
  });
  for (const [i, x] of [0.575, 0.77, 0.893, 0.976, 1].entries())
    expect(Math.abs(offsets[i] - x)).toBeLessThan(0.036);
});

test("Start hands vertical motion to the scroll surface and cancels a horizontal drag", async ({
  page,
}) => {
  await page.goto("/phone");
  const pager = page.locator("[data-start-pager]");
  await pager.scrollIntoViewIfNeeded();
  const tiles = pager.locator('[data-pane="start"]');
  const { x, y, width } = (await pager.boundingBox())!;
  await page.mouse.move(x + width * 0.8, y + 95);
  await page.mouse.down();
  await page.mouse.move(x + width * 0.78, y + 165, { steps: 5 });
  await page.mouse.move(x + width * 0.2, y + 175, { steps: 6 });
  expect((await tiles.boundingBox())!.x).toBeCloseTo(x, 0);
  await page.mouse.up();
  await pager.evaluate((root) =>
    root.addEventListener("gotpointercapture", (e) =>
      root.setAttribute("data-capture", String((e as PointerEvent).pointerId)),
    ),
  );
  await page.mouse.move(x + width * 0.8, y + 110);
  await page.mouse.down();
  await page.mouse.move(x + width * 0.2, y + 110, { steps: 6 });
  const capture = await pager.evaluate((el) => {
    const strip = el.firstElementChild!;
    const id = Number(el.getAttribute("data-capture"));
    if (!strip.hasPointerCapture(id)) return false;
    strip.dispatchEvent(
      new PointerEvent("pointercancel", { pointerId: id, bubbles: true }),
    );
    return true;
  });
  expect(capture).toBe(true);
  await page.mouse.up();
  await expect
    .poll(async () => Math.abs((await tiles.boundingBox())!.x - x))
    .toBeLessThan(0.2);
  await expect(
    page.getByRole("button", { name: "Open Photos", exact: true }),
  ).toBeVisible();
});

test("the Start wave uses the scrolled viewport and holds the pressed Settings tile", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/phone");
  // Keep a whole row above the clip even on tall mobile profiles.
  await page.addStyleTag({ content: "[data-start-pager]{max-height:380px}" });
  const pane = page.locator('[data-start-pager] [data-pane="start"]');
  await pane.scrollIntoViewIfNeeded();
  const before = await pane.evaluate((root) => {
    root.scrollTop = root.scrollHeight;
    const frame = root.getBoundingClientRect();
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      const a = animate.apply(this, args);
      if (this.matches(".wp-tile-sequence-item")) {
        a.pause();
        a.currentTime = 0;
      }
      return a;
    };
    return [...root.querySelectorAll(".wp-tile-sequence-item")].map((el) => {
      const r = el.getBoundingClientRect();
      return {
        selected: !!el.querySelector('[data-phone-focus="tile-settings"]'),
        delay:
          r.bottom <= frame.top || r.top >= frame.bottom
            ? null
            : 145 * (1 - Math.max(0, r.top - frame.top) / frame.height) +
              120 * (1 - (r.left - frame.left) / frame.width),
      };
    });
  });
  await page
    .getByRole("button", { name: "Open Settings", exact: true })
    .click();
  const sequence = pane.locator(".wp-tile-sequence");
  await expect(sequence).toHaveAttribute("data-state", "exiting");
  const tracks = () =>
    sequence.evaluate((root) =>
      [...root.querySelectorAll(".wp-tile-sequence-item")].map((el) => {
        const a = el.getAnimations()[0];
        if (!a) return null;
        const { duration, delay } = a.effect!.getTiming();
        return { duration, delay };
      }),
    );
  const actual = await tracks();
  const latest = Math.max(
    ...before.map((t) => (t.selected ? 0 : t.delay ?? 0)),
  );
  expect(before.some((t) => t.delay === null)).toBe(true);
  for (const [i, t] of before.entries()) {
    if (t.delay === null) expect(actual[i]).toBeNull();
    else {
      expect(actual[i]?.delay).toBeCloseTo(
        t.selected ? latest + 150 : t.delay,
        1,
      );
      expect(actual[i]?.duration).toBe(128);
    }
  }
  await sequence.evaluate((root) =>
    root
      .getAnimations({ subtree: true })
      .filter(
        (a) =>
          a instanceof Animation &&
          (a.effect as KeyframeEffect).target?.matches(
            ".wp-tile-sequence-item",
          ),
      )
      .forEach((a) => a.finish()),
  );
  await expect(
    page.locator('[data-phone-screen="settings"] .wp-transition'),
  ).toHaveAttribute("data-state", "entered");
  await page.getByRole("button", { name: "Phone back" }).click();
  await expect(sequence).toHaveAttribute("data-state", "entering");
  const incoming = await tracks();
  for (const [i, t] of before.entries()) {
    if (t.delay === null) expect(incoming[i]).toBeNull();
    else {
      expect(incoming[i]?.duration).toBe(300);
      expect(incoming[i]?.delay).toBeCloseTo(t.delay, 1);
    }
  }
});

test("Messaging waits for the selected tile, then the title leads visible rows", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/phone");
  const start = page.locator('[data-phone-focus="tile-messages"]');
  await start.waitFor();
  await page.evaluate(() => {
    const original = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      const a = original.apply(this, args);
      if (this.matches(".wp-tile-sequence-item,[data-phone-part]")) {
        a.pause();
        a.currentTime = 0;
      }
      return a;
    };
  });
  await start.click();
  const selected = start.locator("..");
  await expect(
    page.locator("[data-pane=start] .wp-tile-sequence"),
  ).toHaveAttribute("data-state", "exiting");
  await page
    .locator("[data-pane=start] .wp-tile-sequence-item")
    .evaluateAll((els) =>
      els.forEach((el) => {
        for (const a of el.getAnimations())
          if (!el.querySelector('[data-phone-focus="tile-messages"]'))
            a.finish();
      }),
    );
  await expect(page.locator("[data-phone-screen=messages]")).toHaveCount(0);
  await selected.evaluate((el) =>
    el.getAnimations().forEach((a) => a.finish()),
  );
  const app = page.locator("[data-phone-screen=messages] [data-phone-page]");
  await expect(app).toHaveAttribute("data-state", "entering");
  const parts = await app.evaluate((root) => {
    const rect = root.parentElement!.getBoundingClientRect();
    return Array.from(root.querySelectorAll("[data-phone-part]"))
      .map((el) => {
        const a = el.getAnimations()[0];
        if (!a) return null;
        const { delay = 0, duration } = a.effect!.getTiming();
        a.currentTime = Number(duration) + delay;
        return {
          delay,
          duration,
          y: el.getBoundingClientRect().top - rect.top,
          width: rect.width,
        };
      })
      .filter((p) => !!p);
  });
  expect(parts.length).toBeGreaterThan(2);
  for (const p of parts) {
    expect(p.duration).toBe(180);
    expect(p.delay).toBeCloseTo((Math.max(0, p.y) * 180) / p.width, 1);
  }
  expect(parts[0].delay).toBeLessThan(parts[2].delay);
});
