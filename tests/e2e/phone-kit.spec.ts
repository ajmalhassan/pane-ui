import { test, expect } from "@playwright/test";

test("a thread restores its draft, focus and tile through retained visits", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/phone/sdk");
  const press = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await press("Open messaging");
  const draft = page.getByRole("textbox", { name: "New message draft" });
  await draft.fill("keep this");
  const thread = page.getByRole("button", { name: /Maya Chen/ });
  await thread.focus();
  await thread.press("Enter");
  await expect(page.getByRole("textbox", { name: "Reply" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(draft).toHaveValue("keep this");
  await expect(thread).toBeFocused();
  await press("Back");
  await expect(
    page.getByRole("button", { name: "Open messaging" }),
  ).toBeVisible();
});
test("hub arrows wrap and retain one accessible panel", async ({ page }) => {
  await page.goto("/phone/sdk");
  await page.getByRole("button", { name: "Open people" }).click();
  await expect(
    page.locator("[data-phone-current] [data-phone-page]").first(),
  ).toHaveAttribute("data-state", "entered");
  const tabs = page.getByRole("tab");
  await tabs.first().press("ArrowLeft");
  await expect(tabs.last()).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel")).toHaveCount(1);
  await tabs.last().press("ArrowRight");
  await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel")).toHaveCount(1);
});
test("picker stays inside the phone, Escape cancels just the picker and Done commits", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 820 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/phone/sdk");
  await page.getByRole("button", { name: "Open calendar" }).click();
  const date = page.getByRole("button", { name: /Date ·/ });
  await date.click();
  const popup = page.getByRole("dialog");
  await expect(popup).toBeVisible();
  const rect = await popup.boundingBox();
  const phone = await page.locator(".wp-phone-frame").boundingBox();
  expect(rect!.width).toBeCloseTo(phone!.width, 0);
  expect(rect!.x).toBeCloseTo(phone!.x, 0);
  await page.getByRole("spinbutton", { name: "Day" }).press("ArrowDown");
  await page.keyboard.press("Escape");
  await expect(popup).not.toBeVisible();
  await expect(date).toContainText("12/16/2026");
  await date.click();
  await page.getByRole("spinbutton", { name: "Day" }).press("ArrowDown");
  await page.getByRole("button", { name: "done" }).click();
  await expect(date).toContainText("12/17/2026");
});

test("Photos swipes between pictures and Back unwinds the inner stack first", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/phone/sdk");
  const press = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await press("Open photos");
  await press("Open camera roll");
  await press("View mountains");
  const panel = page.getByRole("tabpanel", { name: "mountains" });
  await expect(panel).toBeVisible();
  await panel.scrollIntoViewIfNeeded();
  const rect = (await panel.boundingBox())!;
  await page.mouse.move(rect.x + rect.width * 0.8, rect.y + 25);
  await page.mouse.down();
  await page.mouse.move(rect.x + rect.width * 0.2, rect.y + 25, { steps: 8 });
  await page.mouse.up();
  await expect(page.getByRole("tab", { name: "coast" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await press("Back");
  await expect(
    page.getByRole("button", { name: "View mountains" }),
  ).toBeVisible();
  await press("Back");
  await expect(
    page.getByRole("button", { name: "Open camera roll" }),
  ).toBeVisible();
  await press("Back");
  await expect(page.getByRole("button", { name: "Open photos" })).toBeVisible();
});

for (const [profile, duration] of [
  ["8.1", 720],
  ["8.0", 1400],
] as const) {
  test(`quarter speed covers the selected tile and both heading tracks in ${profile}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/phone/sdk");
    await page.getByRole("button", { name: "WP " + profile }).click();
    await page.getByRole("button", { name: "0.25×" }).click();
    await page.getByRole("button", { name: "Open messaging" }).click();
    const root = page.locator(".wp-phone-frame");
    const rates = await root.evaluate((el) =>
      el
        .getAnimations({ subtree: true })
        .filter((a) =>
          (a.effect as KeyframeEffect).target?.matches(
            ".wp-tile-sequence-item",
          ),
        )
        .map((a) => {
          const rate = a.playbackRate;
          a.finish();
          return rate;
        }),
    );
    expect(rates.length).toBeGreaterThan(1);
    expect(rates.every((rate) => rate === 0.25)).toBe(true);
    await expect(root.locator('[data-phone-part="heading"]')).toBeAttached();
    const tracks = await root.evaluate((el) =>
      Array.from(
        el.querySelectorAll(
          '[data-phone-part="title"],[data-phone-part="heading"]',
        ),
        (n) => n.getAnimations()[0]?.effect?.getTiming(),
      ),
    );
    expect(tracks.map((t) => t?.duration)).toEqual([duration, duration]);
    expect(tracks[0]?.delay).toBeGreaterThan(0);
    expect(tracks[1]?.delay).toBeGreaterThan(tracks[0]!.delay!);
  });
}

test("the photo mask rises over a stationary grid and Back exposes the same grid", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/phone/sdk");
  const press = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await press("Open photos");
  await press("Open camera roll");
  const grid = page.locator(".wp-phone-grid:visible").last();
  const original = await grid.boundingBox();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.evaluate(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      const a = animate.apply(this, args);
      if (this.matches("[data-photo-mask],[data-photo-view]")) {
        a.pause();
        a.currentTime = 0;
      }
      return a;
    };
  });
  const source = page.getByRole("button", { name: "View mountains" });
  await source.focus();
  await source.press("Enter");
  const viewer = page.locator("[data-photo-view]");
  await expect(viewer).toBeAttached({ timeout: 1600 });
  const sample = async (t: number) =>
    viewer.evaluate((node, t) => {
      const mask = node.parentElement!.querySelector("[data-photo-mask]")!;
      for (const a of node.parentElement!.getAnimations({ subtree: true }))
        a.currentTime = t;
      const style = getComputedStyle(node);
      const y = (el: Element) =>
        (new DOMMatrixReadOnly(getComputedStyle(el).transform).m42 * 350) /
        node.getBoundingClientRect().height;
      return { y: y(node), mask: y(mask), opacity: Number(style.opacity) };
    }, t);
  expect((await sample(33)).mask).toBeCloseTo(100, 1);
  // Firefox interpolates the fractional offset to within ~1e-7 of zero.
  expect((await sample(216)).opacity).toBeCloseTo(0, 5);
  expect((await sample(233)).opacity).toBeCloseTo(1, 5);
  expect(await grid.boundingBox()).toEqual(original);
  await viewer.evaluate((node) =>
    node
      .parentElement!.getAnimations({ subtree: true })
      .forEach((a) => a.finish()),
  );
  await press("Back");
  expect((await sample(300)).y).toBeCloseTo(76, 1);
  await viewer.evaluate((node) =>
    node
      .parentElement!.getAnimations({ subtree: true })
      .forEach((a) => a.finish()),
  );
  await expect(source).toBeFocused();
});
