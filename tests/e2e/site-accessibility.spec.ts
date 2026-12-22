import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const pages = [
  ["/", "Windows Phone UI for React"],
  ["/?app=people", "people"],
  ["/?app=photos", "photos"],
  ["/?app=music", "music"],
  ["/?app=components", "components"],
  ["/?app=phone", "my first phone"],
  ["/docs", "Pane UI"],
  ["/docs/installation", "Installation"],
] as const;

for (const width of [320, 1440]) {
  for (const [path, heading] of pages) {
    test(`public accessibility scan: ${path} at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(path);
      const title = page.getByRole("heading", {
        name: heading,
        exact: true,
        level: 1,
      });
      await expect(title).toBeVisible();
      if (path.includes("?app=")) await expect(title).toBeFocused();
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(results.violations).toEqual([]);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    });
  }
}
