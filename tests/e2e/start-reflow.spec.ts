import { expect, test } from "@playwright/test";

for (const width of [320, 390, 768, 1440]) {
  test(`Start keeps tile proportions at normal text size (${width}px)`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/");
    const box = (name: string) =>
      page
        .getByRole("link", { name: `Open ${name}`, exact: true })
        .boundingBox();
    await expect(
      page.getByRole("link", { name: "Open music", exact: true }),
    ).toBeVisible();
    const small = (await box("Motion"))!;
    const people = (await box("people"))!;
    const photos = (await box("photos"))!;
    const music = (await box("music"))!;
    expect(Math.abs(small.width - small.height)).toBeLessThan(2);
    expect(Math.abs(people.width - people.height)).toBeLessThan(2);
    expect(
      Math.abs(photos.width - (2 * photos.height + (width <= 600 ? 8 : 10))),
    ).toBeLessThan(2);
    expect(Math.abs(music.height - photos.height)).toBeLessThan(2);
    for (const name of ["components", "examples"]) {
      const tile = (await box(name))!;
      expect(Math.abs(tile.width - tile.height)).toBeLessThan(2);
    }
    const examples = (await box("examples"))!;
    const icon = (await page
      .getByRole("link", { name: "Open examples", exact: true })
      .locator("svg")
      .boundingBox())!;
    expect(
      Math.abs(icon.x + icon.width / 2 - examples.x - examples.width / 2),
    ).toBeLessThan(2);
    expect(
      Math.abs(icon.y + icon.height / 2 - examples.y - examples.height / 2),
    ).toBeLessThan(2);
  });
}

for (const mode of ["text-200", "spacing", "both"] as const) {
  for (const width of [320, 768, 1440]) {
    test(`Start text remains inside tiles without overlapping labels (${mode}, ${width}px)`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize({ width, height: 1000 });
      await page.goto("/");
      await expect(
        page.getByRole("link", { name: "Open music", exact: true }),
      ).toBeVisible();
      await expect(page.locator(".wp-board-label")).toHaveCount(7);
      await page.evaluate((mode) => {
        const nodes = document.querySelectorAll<HTMLElement>(
          '.wp-board-label, [class*="track"] strong, [class*="track"] > span, [class*="phoneText"], [class*="phoneText"] small, strong[class*="word"]',
        );
        const sizes = Array.from(nodes, (node) =>
          parseFloat(getComputedStyle(node).fontSize),
        );
        nodes.forEach((node, index) => {
          if (mode !== "spacing") node.style.fontSize = `${sizes[index] * 2}px`;
          if (mode !== "text-200") {
            node.style.lineHeight = "1.5";
            node.style.letterSpacing = "0.12em";
            node.style.wordSpacing = "0.16em";
          }
        });
      }, mode);
      const problems = await page.evaluate(() => {
        const nodes = document.querySelectorAll<HTMLElement>(
          '.wp-board-label, [class*="track"], [class*="phoneText"], strong[class*="word"]',
        );
        return Array.from(nodes).flatMap((node) => {
          const tile = node.closest("a")!;
          const rect = node.getBoundingClientRect(),
            bounds = tile.getBoundingClientRect();
          const label = tile
            .querySelector(".wp-board-label")!
            .getBoundingClientRect();
          const outside =
            rect.left < bounds.left - 1 ||
            rect.right > bounds.right + 1 ||
            rect.top < bounds.top - 1 ||
            rect.bottom > bounds.bottom + 1 ||
            node.scrollWidth > node.clientWidth + 1;
          const overlap =
            !node.matches(".wp-board-label") && rect.bottom > label.top + 1;
          return outside || overlap
            ? [{ text: node.textContent, outside, overlap }]
            : [];
        });
      });
      expect(problems).toEqual([]);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    });
  }
}
