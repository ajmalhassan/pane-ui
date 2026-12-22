import { expect, test } from "@playwright/test";
import { catalog, exampleIds } from "../../examples/shared/catalog";

for (const id of exampleIds) {
  test("plain React opens " + catalog[id].name, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("response", (response) => {
      if (response.status() >= 400) errors.push(response.url());
    });
    await page.goto("/?example=" + id);
    if (id === "start") {
      await expect(
        page.getByRole("link", { name: "Open my first phone" }),
      ).toBeVisible();
    } else {
      const nav = page.getByRole("navigation", { name: "Choose an example" });
      await expect(nav.locator('a[aria-current="page"]')).toHaveText(
        catalog[id].name,
      );
      const theme = page.locator("main > .wp-theme");
      const title = theme.locator("h2.wp-page-heading");
      await expect(title).toHaveCount(1);
      await expect(title).toHaveCSS("font-weight", "300");
      // Changing the Theme must reach text inside a copied example too.
      await theme.evaluate((element) => {
        element.style.setProperty("--wp-font", "PaneProbe, sans-serif");
        element.style.setProperty("--wp-display-weight", "400");
      });
      await expect(title).toHaveCSS("font-weight", "400");
      const overrides = await theme.evaluate((element) =>
        Array.from(
          element.querySelectorAll(
            "h2, h3, p, button, input, label, td, time, .wp-board-label, .wp-board-badge, .wp-tile-label",
          ),
        )
          .filter(
            (node) => !getComputedStyle(node).fontFamily.includes("PaneProbe"),
          )
          .map((node) => node.tagName + " " + node.textContent?.slice(0, 30)),
      );
      expect(overrides).toEqual([]);
      await theme.evaluate((element) => {
        element.style.removeProperty("--wp-font");
        element.style.removeProperty("--wp-display-weight");
      });
    }

    for (const width of [320, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth), {
          message: id + " overflows at " + width,
        })
        .toBeLessThanOrEqual(width);
    }

    if (id === "start") {
      const phone = page.getByRole("link", { name: "Open my first phone" });
      await phone.click();
      await page
        .getByRole("button", { name: "Open Settings", exact: true })
        .click();
      await expect(
        page.getByRole("heading", { name: "settings", exact: true }),
      ).toBeVisible();
      await page
        .getByRole("button", { name: "Phone back", exact: true })
        .click();
      await page
        .getByRole("button", { name: "Back to board", exact: true })
        .click();
      await expect(phone).toBeFocused();
    }
    expect(errors).toEqual([]);
  });
}
