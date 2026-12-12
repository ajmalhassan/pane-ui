import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { exampleIds, catalog } from "../../examples/shared/catalog";
import { readFile } from "node:fs/promises";

test("all gallery routes expose complete, matching source files", async ({
  request,
  page,
}) => {
  const index = await request.get("/llms.txt");
  expect(index.ok()).toBeTruthy();
  const links = await index.text();
  await page.goto("/examples");
  for (const id of exampleIds) {
    const route = "/examples/" + id;
    const card = page.locator('main a[href="' + route + '"]');
    await expect(card).toBeVisible();
    const clear = await card.evaluate((link) => {
      const text = link.querySelector("p")!.getBoundingClientRect();
      const arrow = link
        .querySelector(":scope > span:last-child")!
        .getBoundingClientRect();
      return text.right < arrow.left || text.bottom < arrow.top;
    });
    expect(clear, id + " description should clear the arrow").toBe(true);
    expect(links).toContain(route + "/source.md");
    const res = await request.get(route + "/source.md");
    expect(res.headers()["content-type"]).toContain("text/markdown");
    const source = await res.text();
    expect(source).toContain("@pane-ui/react/tiles.css");
    for (const name of catalog[id].files) {
      expect(source).toContain(
        await readFile("examples/shared/" + name, "utf8").then((s) =>
          s.trimEnd(),
        ),
      );
    }
  }
  expect((await request.get("/examples/missing/source.md")).status()).toBe(404);
});

for (const width of [320, 1280]) {
  test(
    "all examples reflow and pass automated accessibility checks at " + width,
    async ({ page }) => {
      test.setTimeout(120_000);
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      for (const id of exampleIds) {
        await page.goto("/examples/" + id);
        await expect(page.getByRole("heading", { level: 1 })).toHaveText(
          catalog[id].title,
        );
        await page.locator("#source summary").first().click();
        await expect(
          page.getByRole("button", { name: /^Copy / }).first(),
        ).toBeVisible();
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          id,
        ).toBe(true);
        const violations = (
          await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
            .analyze()
        ).violations;
        expect
          .soft(
            violations.map((v) => [
              v.id,
              v.nodes.map((n) => [n.target, n.failureSummary]),
            ]),
            id,
          )
          .toEqual([]);
      }
    },
  );
}

test("edit and play a beat, navigate with arrows and stop", async ({
  page,
}) => {
  await page.goto("/examples/beats");
  const kick = page.getByRole("button", { name: "Kick step 1" });
  await expect(kick).toHaveAttribute("aria-pressed", "true");
  await kick.press("Space");
  await expect(kick).toHaveAttribute("aria-pressed", "false");
  await kick.press("ArrowDown");
  await expect(page.getByRole("button", { name: "Clap step 1" })).toBeFocused();
  await expect(
    page.locator('[aria-label="Drum pattern"] button[tabindex="0"]'),
  ).toHaveCount(1);
  await page.getByRole("button", { name: "Clear" }).click();
  await expect(page.locator("button[aria-pressed=true]")).toHaveCount(0);
  await page.getByRole("button", { name: "Shuffle" }).click();
  await page.getByRole("slider", { name: "Tempo" }).press("ArrowRight");
  await expect(page.getByText("113 BPM")).toBeVisible();
  await page.getByRole("button", { name: "Play loop" }).click();
  await expect(page.locator("button[data-playing=true]")).toHaveCount(4);
  await page.getByRole("button", { name: "Stop loop" }).click();
  await expect(page.locator("button[data-playing=true]")).toHaveCount(0);
});

test("trip lists preserve packed state and restore removed items", async ({
  page,
}) => {
  await page.goto("/examples/pack");
  const input = page.getByRole("textbox", { name: "Add an item" });
  await input.fill("  TRAIL SHOES  ");
  await input.press("Enter");
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await input.fill("Notebook");
  await input.press("Enter");
  const check = page.getByRole("checkbox", { name: "Notebook" });
  await check.check();
  await expect(page.getByText("1 of 6 packed")).toBeVisible();
  await page.getByRole("button", { name: "Remove Notebook" }).click();
  await expect(check).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await page.getByRole("button", { name: "Seaside" }).click();
  await expect(check).toHaveCount(0);
  await page.getByRole("button", { name: "Highlands" }).click();
  await expect(check).toBeChecked();
});

test("focus timer can pause, resume and finish exactly once after a long sleep", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/examples/focus");
  await page.getByRole("textbox").fill("Make tea");
  await page.getByRole("button", { name: /One minute/ }).click();
  await page.getByRole("button", { name: "Start timer" }).click();
  await page.clock.fastForward(10000);
  await page.getByRole("button", { name: "Pause" }).click();
  const paused = await page.getByRole("timer").innerText();
  await page.clock.fastForward(80000);
  await expect(page.getByRole("timer")).toHaveText(paused);
  await page.getByRole("button", { name: "Resume" }).click();
  await page.clock.fastForward(100000);
  await expect(page.getByText("Make tea · 1 min")).toBeVisible();
  await expect(page.getByRole("timer")).toHaveText("00:00");
  await page.getByRole("button", { name: "Start again" }).click();
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(page.getByRole("timer")).toHaveText("01:00");
});

test("copy file offers the exact displayed source and recovers from clipboard denial", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text: string) => {
          if (document.body.dataset.copied) throw new Error("Denied");
          document.body.dataset.copied = text;
        },
      },
    });
  });
  await page.goto("/examples/focus");
  await page.locator("#source summary").first().click();
  const button = page.getByRole("button", {
    name: "Copy file FocusExample.tsx",
  });
  await button.click();
  await expect(page.getByText("Copied FocusExample.tsx")).toBeVisible();
  expect(await page.locator("body").getAttribute("data-copied")).toBe(
    await page.locator("#source details pre code").first().textContent(),
  );
  await button.click();
  await expect(page.getByText(/Select the code below/)).toBeVisible();
});

test("featured covers, filters, guide and generated manifest lead to the working examples", async ({
  page,
  request,
}) => {
  await page.goto("/");
  const featured = page.getByRole("region", { name: "Featured examples" });
  for (const id of ["portfolio", "home", "analytics", "blog"])
    await expect(
      featured.locator('a[href="/examples/' + id + '"]'),
    ).toBeVisible();
  await featured.getByRole("link", { name: "View more" }).click();
  await expect(page).toHaveURL(/\/examples$/);
  await page.getByRole("button", { name: "Publishing" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "2 examples" }),
  ).toBeVisible();
  await expect(page.locator('main a[href="/examples/dashboard"]')).toHaveCount(
    0,
  );
  await page.getByRole("button", { name: "All", exact: true }).click();
  await expect(
    page.locator('main a[href="/examples/dashboard"]'),
  ).toBeVisible();
  const api = await (await request.get("/api.json")).json();
  expect(api.exports.TileBoard.props).toContainEqual(
    expect.objectContaining({ name: "groups", required: true }),
  );
  expect(await (await request.get("/agent.md")).text()).toContain(
    "applyTileEdit",
  );
});

test("spatial arrows follow room geometry, RTL and container stacking", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1350, height: 900 });
  await page.goto("/examples/home");
  const group = page.getByRole("group", { name: "Room controls" });
  const button = (name: string) => group.getByRole("button", { name });
  await expect(group.locator('[tabindex="0"]')).toHaveCount(1);
  await button("Thermostat").press("ArrowRight");
  await expect(button("Floor lamp")).toBeFocused();
  await button("Desk lamp").press("ArrowRight");
  await expect(button("Counter lights")).toBeFocused();
  await group.evaluate((root) => root.setAttribute("dir", "rtl"));
  await button("Counter lights").press("ArrowRight");
  await expect(button("Desk lamp")).toBeFocused();
  await page.setViewportSize({ width: 320, height: 720 });
  await expect(group.getByText("Living room")).toBeVisible();
  await button("Thermostat").press("ArrowDown");
  await expect(button("Desk lamp")).toBeFocused();
  await button("Thermostat").press("Enter");
  await page.getByRole("button", { name: "Raise temperature" }).click();
  await page.getByRole("button", { name: "Save temperature" }).click();
  await expect(button("Thermostat")).toHaveAccessibleDescription(
    "Set to 23 °C",
  );
  await expect(button("Thermostat")).toBeFocused();
});

test("rearrange a board, undo and persist only a requested snapshot", async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/examples/dashboard");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const first = page
    .getByRole("group", { name: "Pinned tiles" })
    .getByRole("button")
    .first();
  await button("Edit layout").click();
  if (!isMobile) {
    await button("Tasks").dragTo(button("Agenda"));
    await expect(first).toHaveAccessibleName("Tasks");
    await button("Undo").click();
    await expect(first).toHaveAccessibleName("Agenda");
  }
  await button("Agenda").click();
  await button("Move later").press("Enter");
  await expect(first).toHaveAccessibleName("Tasks");
  await button("Make square").click();
  await button("Save layout").click();
  await page.reload();
  await expect(first).toHaveAccessibleName("Tasks");
  await expect(button("Agenda")).not.toHaveAttribute("data-wide", "true");
  await button("Edit layout").click();
  await button("Reset layout").click();
  await page.reload();
  await expect(first).toHaveAccessibleName("Agenda");
});

test("read a story, browse a project and return to its trigger", async ({
  page,
}) => {
  await page.goto("/examples/blog");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const title = "The city after the last train";
  await page.getByRole("searchbox").fill("bakery");
  await button(title).click();
  await button("Save story").click();
  await button("Back to stories").click();
  await expect(button(title)).toBeFocused();
  await page.goto("/examples/portfolio");
  await button("View Common Frequency").press("Enter");
  await expect(
    page.getByRole("dialog", { name: "Common Frequency" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button("View Common Frequency")).toBeFocused();
});

test("checkout is local and reports the correct total", async ({ page }) => {
  await page.goto("/examples/shop");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Add Arc Lamp to cart").click();
  await button("Cart (1)").click();
  await button("Increase Arc Lamp quantity").click();
  await button("Place demo order").click();
  await expect(
    page.getByRole("dialog", { name: "Demo order confirmed" }),
  ).toContainText("$116.00");
  await button("Start over").click();
  await expect(button("Cart (0)")).toBeFocused();
});

test("change task stages and inspect matching report totals", async ({
  page,
}) => {
  await page.goto("/examples/projects");
  const task = page.getByRole("combobox", {
    name: "Stage for Write the route notes",
  });
  await task.selectOption("done");
  await expect(task).toBeFocused();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(task).toHaveValue("active");
  await page.goto("/examples/analytics");
  await page.getByRole("button", { name: "28 days" }).click();
  await page.getByText("View delivery data", { exact: true }).click();
  await expect(page.getByRole("row", { name: /Nov 15–21/ })).toContainText(
    "1,012",
  );
});

test("departures preserve stale rows through an interruption", async ({
  page,
}) => {
  await page.goto("/examples/departures");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Pause automatic updates").click();
  await button("Refresh now").click();
  await expect(page.locator("[data-feed=ready]")).toContainText("14:06");
  await button("Refresh now").click();
  await expect(button("Retry feed")).toBeVisible();
  await expect(page.getByText("Departed", { exact: true })).toBeVisible();
  await button("Retry feed").click();
  await expect(page.locator("[data-feed=ready]")).toContainText("14:12");
});

test("play a preview and reopen a shared beat without autoplay", async ({
  page,
}) => {
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.goto("/examples/music");
  await button("Transit").click();
  await button("Play").click();
  await button("Pause").click();
  await button("Back to records").click();
  await expect(button("Transit")).toBeFocused();
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: (value: string) => (document.body.dataset.url = value),
      },
    }),
  );
  await page.goto("/examples/beats");
  await button("Kick step 1").click();
  await button("Copy loop link").click();
  const url = await page.locator("body").getAttribute("data-url");
  expect(url).toContain("beat=112-");
  await page.goto(url!);
  await expect(button("Kick step 1")).toHaveAttribute("aria-pressed", "false");
  await expect(button("Play loop")).toBeVisible();
});
