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
  const article = page.locator("article").filter({ has: button("Save story") });
  const family = await page
    .locator(".wp-theme h2")
    .first()
    .evaluate((node) => getComputedStyle(node).fontFamily);
  await expect(article.getByRole("heading", { name: title })).toHaveCSS(
    "font-weight",
    "300",
  );
  await expect(article.locator("p").last()).toHaveCSS("font-family", family);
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
  const product = button("Arc Lamp, $58.00");
  await product.click();
  await expect(page.getByRole("dialog", { name: "Arc Lamp" })).toContainText(
    "powder-coated steel",
  );
  await button("Continue shopping").click();
  await expect(product).toBeFocused();
  await button("Add Arc Lamp to cart").click();
  await expect(button("Cart (1)")).toContainText("$58.00");
  await button("Cart (1)").click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Increase Arc Lamp quantity" })
    .click();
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

test("example titles have their theme on first render before hydration", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false });
  try {
    for (const id of exampleIds) {
      if (id === "start") continue;
      await page.goto("/examples/" + id);
      const title = page.locator("main .wp-theme h2.wp-page-heading");
      await expect(title, id).toBeVisible();
      await expect(title, id).toHaveCSS("font-weight", "300");
    }
  } finally {
    await page.close();
  }
});

test("page titles and actions reflow with doubled text on narrow screens", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const id of exampleIds.filter((id) => id !== "start")) {
    await page.goto("/examples/" + id);
    await page.addStyleTag({ content: "html { font-size: 200% !important }" });
    const demo = page
      .locator("main .wp-theme")
      .filter({ has: page.locator("h2.wp-page-heading") })
      .first();
    await expect(demo.locator("h2.wp-page-heading")).toBeVisible();
    const clipped = await demo.evaluate((root) =>
      Array.from(root.querySelectorAll("h2, h3, p, button, .wp-text"))
        .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 2)
        .map((el) => el.textContent?.slice(0, 50)),
    );
    expect(clipped, id).toEqual([]);
    if (id === "pack") {
      const remove = demo.getByRole("button", { name: "Remove Trail shoes" });
      await expect(remove).toHaveCSS("width", "48px");
      await expect(remove.locator("svg")).toHaveCSS("width", "22px");
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      id,
    ).toBeLessThanOrEqual(320);
  }
});

test("Coast Rail keeps saved trains across station changes and reloads", async ({
  page,
}) => {
  await page.goto("/examples/station");
  const from = page.getByRole("combobox", { name: "From" });
  await from.selectOption({ label: "North Pier" });
  const save = page.getByRole("button", {
    name: "Save 08:15 from North Pier to Beacon Hill",
  });
  await save.click();
  await expect(save).toHaveAttribute("aria-pressed", "true");
  await from.selectOption({ label: "Westhaven" });
  await page.reload();
  const tab = page.getByRole("tab", { name: "saved (1)" });
  await tab.click();
  await save.click();
  await expect(page.getByRole("tab", { name: "saved (0)" })).toBeFocused();
  await expect(
    page.getByRole("heading", { name: "No saved departures" }),
  ).toBeVisible();
});

for (const id of ["station", "blog", "inbox"]) {
  test(
    id +
      " slides panels and the selection line together and retraces a partial slide",
    async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.goto("/examples/" + id);
      const pivot = page.locator("main .wp-pivot");
      const tabs = pivot.getByRole("tab");
      await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
      await tabs.first().focus();
      // Pause on a known frame, independent of frame rate and CI load.
      const step = (index: number, ms: number) =>
        pivot.evaluate(
          async (root, [index, ms]) => {
            const triggers =
              root.querySelectorAll<HTMLButtonElement>("[role=tab]");
            triggers[index].click();
            await new Promise(requestAnimationFrame);
            const panels =
              root.querySelectorAll<HTMLElement>("[role=tabpanel]");
            const animations = root
              .getAnimations({ subtree: true })
              .filter((a) => {
                const target = (a.effect as KeyframeEffect).target;
                return (
                  target === root ||
                  target?.matches(".wp-pivot-line,.wp-pivot-panel")
                );
              });
            for (const animation of animations) {
              animation.pause();
              animation.currentTime = ms;
            }
            const a = panels[0].getBoundingClientRect();
            const b = panels[1].getBoundingClientRect();
            const line = root
              .querySelector(".wp-pivot-line")!
              .getBoundingClientRect();
            const start = triggers[0].getBoundingClientRect();
            const end = triggers[1].getBoundingClientRect();
            return {
              first: a.x,
              second: b.x,
              gap: b.left - a.right,
              line: line.x,
              start: start.x,
              end: end.x,
              height: root.getBoundingClientRect().height,
              width: root.clientWidth,
              origin: root.getBoundingClientRect().x,
              outgoing:
                panels[1 - index].inert &&
                panels[1 - index].getAttribute("aria-hidden") === "true",
              scroll: document.documentElement.scrollWidth - innerWidth,
            };
          },
          [index, ms],
        );
      const forward = await step(1, 130);
      expect(forward.first).toBeLessThan(forward.origin);
      expect(forward.second).toBeGreaterThan(forward.origin);
      expect(forward.second).toBeLessThan(forward.origin + forward.width);
      expect(forward.gap).toBeGreaterThan(5);
      expect(forward.line).toBeGreaterThan(forward.start);
      expect(forward.line).toBeLessThan(forward.end);
      expect(forward.outgoing).toBe(true);
      expect(forward.scroll).toBeLessThanOrEqual(0);
      await expect(pivot.getByRole("tabpanel")).toHaveCount(1);
      const back = await step(0, 0);
      expect(back.outgoing).toBe(true);
      for (const key of ["first", "second", "height", "line"] as const)
        expect(Math.abs(back[key] - forward[key]), key).toBeLessThan(2);
      await pivot.evaluate((n) =>
        n.getAnimations({ subtree: true }).forEach((a) => a.finish()),
      );
      await expect(
        pivot.locator('[role="tabpanel"]:not([hidden])'),
      ).toHaveCount(1);
      await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
      await tabs.first().press("ArrowRight");
      await expect(tabs.nth(1)).toBeFocused();
      await page.emulateMedia({ reducedMotion: "reduce" });
      await expect(pivot).not.toHaveAttribute("data-sliding", "true");
      await tabs.nth(1).press("ArrowLeft");
      await expect(tabs.first()).toBeFocused();
      await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
      await expect(pivot.locator("[data-leaving]")).toHaveCount(0);
    },
  );
}

for (const [id, open, back] of [
  ["pack", "Seaside", "Highlands"],
  ["dashboard", "Tasks", "Agenda"],
  ["blog", "The city after the last train", "Back to stories"],
  ["inbox", /Saturday by the water/, "Back to inbox"],
  ["music", "Daybreak", "Transit"],
] as const) {
  test(
    id + " keeps both screens aligned through a quick return",
    async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.goto("/examples/" + id);
      if (id === "music") {
        await page
          .getByRole("button", { name: "Transit", exact: true })
          .click();
        await expect(
          page.locator("main .wp-transition:has(.wp-views)"),
        ).toHaveAttribute("data-state", "entered");
      }
      const button = (name: string | RegExp) =>
        page.getByRole("button", { name, exact: true });
      await button(open).focus();
      const sample = (name: string | RegExp, time: number) =>
        button(name).evaluate(async (element, ms) => {
          (element as HTMLElement).click();
          await new Promise(requestAnimationFrame);
          const root = document.querySelector<HTMLElement>(
            "main .wp-views[data-sliding]",
          )!;
          const leaving = root.querySelector<HTMLElement>(
            ":scope > [data-leaving]",
          )!;
          const next = root.querySelector<HTMLElement>(":scope > [data-view]")!;
          const tracks = [root, leaving, next].flatMap((el) =>
            el.getAnimations(),
          );
          for (const track of tracks) {
            track.pause();
            track.currentTime = ms;
          }
          const origin = root.getBoundingClientRect();
          return {
            oldX: leaving.getBoundingClientRect().x - origin.x,
            newX: next.getBoundingClientRect().x - origin.x,
            height: origin.height,
            width: origin.width,
            inert:
              leaving.inert && leaving.getAttribute("aria-hidden") === "true",
            focus: leaving.contains(document.activeElement),
          };
        }, time);
      const forward = await sample(open, 130);
      expect(forward.inert).toBe(true);
      expect(forward.focus).toBe(false);
      expect(forward.oldX).toBeLessThan(0);
      expect(forward.newX).toBeGreaterThan(0);
      expect(forward.newX - forward.oldX).toBeGreaterThan(forward.width);
      const reverse = await sample(back, 0);
      expect(reverse.inert).toBe(true);
      expect(Math.abs(reverse.oldX - forward.newX)).toBeLessThan(2);
      expect(Math.abs(reverse.newX - forward.oldX)).toBeLessThan(2);
      expect(Math.abs(reverse.height - forward.height)).toBeLessThan(2);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await expect(page.locator("main .wp-views > [data-leaving]")).toHaveCount(
        0,
      );
      if (id === "blog" || id === "inbox")
        await expect(button(open)).toBeFocused();
      await button(open).click();
      await expect(page.locator("main .wp-views > [data-leaving]")).toHaveCount(
        0,
      );
      await expect(button(back)).toBeVisible();
    },
  );
}

test("the report cursor moves from its previous point and respects a change in motion preference", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/examples/analytics");
  const plot = page.getByRole("group", {
    name: "Inspect a delivery data point",
  });
  await plot.getByRole("button").first().focus();
  const position = await plot.evaluate(async (root) => {
    const cursor = root.querySelector("[data-reflow=cursor]")!;
    const x = () => cursor.getBoundingClientRect().x;
    const start = x();
    root.querySelector("button")!.click();
    await new Promise(requestAnimationFrame);
    const [motion] = cursor.getAnimations();
    motion.pause();
    motion.currentTime = 0;
    const first = x();
    motion.currentTime = 80;
    const middle = x();
    motion.currentTime = 240;
    const end = x();
    motion.currentTime = 80;
    return { start, first, middle, end };
  });
  expect(Math.abs(position.start - position.first)).toBeLessThan(1);
  expect(position.middle).toBeLessThan(position.start);
  expect(position.middle).toBeGreaterThan(position.end);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const cursor = plot.locator("[data-reflow=cursor]");
  await expect
    .poll(() => cursor.evaluate((el) => el.getAnimations().length))
    .toBe(0);
  await plot.getByRole("button").last().click();
  expect(await cursor.evaluate((el) => el.getAnimations().length)).toBe(0);
});

test("the project dialog leaves through its entrance and returns focus", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/examples/portfolio");
  const trigger = page.getByRole("button", { name: "View Common Frequency" });
  await trigger.focus();
  const endpoint = (button: typeof trigger, exit: boolean) =>
    button.evaluate(async (el, exit) => {
      (el as HTMLElement).click();
      await new Promise(requestAnimationFrame);
      const panel = document.querySelector<HTMLElement>(
        "dialog[open] .wp-dialog-panel",
      )!;
      const [motion] = panel.getAnimations();
      const frames = (motion.effect as KeyframeEffect).getKeyframes();
      const edge = frames[exit ? frames.length - 1 : 0];
      motion.finish();
      return {
        transform: edge.transform,
        origin: edge.transformOrigin,
        inert: panel.inert,
      };
    }, exit);
  const enter = await endpoint(trigger, false);
  expect(enter.inert).toBe(false);
  expect(enter.transform).toContain("scale");
  const close = page.getByRole("button", { name: "Close project" });
  await expect(close).toBeFocused();
  expect(await endpoint(close, true)).toEqual({ ...enter, inert: true });
  await expect(trigger).toBeFocused();
});

test("moving a tile and undoing mid-flight preserves its position", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/examples/dashboard");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Edit layout").click();
  await expect(page.locator("main .wp-views")).not.toHaveAttribute(
    "data-sliding",
    "true",
  );
  await button("Agenda").click();
  const step = (label: string, ms: number) =>
    button(label).evaluate(async (el, ms) => {
      const tile = document.querySelector<HTMLElement>("[data-reflow=agenda]")!;
      const position = () => {
        const { x, y } = tile.getBoundingClientRect();
        const root = tile
          .closest("[data-reflow-root]")!
          .getBoundingClientRect();
        return { x: x - root.x, y: y - root.y };
      };
      const before = position();
      (el as HTMLElement).click();
      await new Promise(requestAnimationFrame);
      const animation = tile
        .getAnimations()
        .find((a) => (a.effect as KeyframeEffect).getKeyframes()[0].transform)!;
      animation.pause();
      animation.currentTime = ms;
      return { before, after: position() };
    }, ms);
  const move = await step("Move later", 90);
  expect(Math.abs(move.before.y - move.after.y)).toBeGreaterThan(5);
  const undo = await step("Undo", 0);
  expect(Math.abs(undo.after.y - move.after.y)).toBeLessThan(2);
  expect(Math.abs(undo.after.x - move.after.x)).toBeLessThan(2);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect
    .poll(() =>
      page
        .locator("[data-reflow=agenda]")
        .evaluate((el) => el.getAnimations().length),
    )
    .toBe(0);
});

test("festival bookmarks stay clickable and overlapping films can be resolved", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 650 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/examples/festival");
  for (const name of ["Sun Ferry", "The Listening Room"]) {
    await page.getByRole("button", { name: "Save " + name }).click();
  }
  await expect(page.getByRole("link", { name: /^Sun Ferry,/ })).toContainText(
    "Clashes with The Listening Room",
  );
  await expect(
    page.getByRole("link", { name: /^The Listening Room,/ }),
  ).toContainText("Clashes with Sun Ferry");
  const saved = page.getByRole("tab", { name: /saved 2/ });
  await saved.click();
  await expect(page.getByText("1 clash", { exact: true })).toBeVisible();
  const link = page.getByRole("link", { name: "Sun Ferry", exact: true });
  await expect(link).toHaveAccessibleDescription(
    /Clashes with The Listening Room/,
  );
  await link.click();
  await page.getByRole("button", { name: "Keep Sun Ferry only" }).click();
  await page.getByRole("button", { name: "Back to programme" }).click();
  await expect(link).toBeFocused();
  await page.reload();
  await expect(page.getByRole("tab", { name: "saved 1" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(
    page.getByText("No clashes in your schedule.", { exact: true }),
  ).toBeVisible();
  await page.addStyleTag({ content: "html {font-size:200% !important}" });
  await expect
    .poll(() =>
      page.getByRole("tab", { name: "saved 1" }).evaluate((tab) => {
        const { left, right } = tab.getBoundingClientRect();
        const box = tab.parentElement!.getBoundingClientRect();
        return left >= box.left - 1 && right <= box.right + 1;
      }),
    )
    .toBe(true);
  await expect
    .poll(() =>
      link.evaluate(
        (el) =>
          el.nextElementSibling!.getBoundingClientRect().top >=
          el.getBoundingClientRect().bottom,
      ),
    )
    .toBe(true);
  await page.getByRole("button", { name: "Remove Sun Ferry" }).click();
  const browse = page.getByRole("button", { name: "Browse Friday" });
  await expect(browse).toBeFocused();
  await browse.click();
  await expect(page.getByRole("tab", { name: /Friday/ })).toBeFocused();
  const poster = page.getByRole("link", { name: /The Listening Room/ });
  await expect
    .poll(() =>
      poster.evaluate((tile) => {
        const label = tile
          .querySelector(".wp-board-label")!
          .getBoundingClientRect();
        const rect = tile.getBoundingClientRect();
        return (
          label.top >= rect.top - 0.01 && label.bottom <= rect.bottom + 0.01
        );
      }),
    )
    .toBe(true);
});

test("festival Back restores the last poster after a full reverse slide", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 650 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/examples/festival");
  await page.getByRole("tab", { name: /Saturday/ }).click();
  const last = page.getByRole("link", { name: /Tidal Clock/ });
  await last.scrollIntoViewIfNeeded();
  await last.focus();
  await last.press("Enter");
  const back = page.getByRole("button", { name: "Back to programme" });
  await expect(back).toBeFocused();
  const views = page.locator("main .wp-views");
  await expect(views).not.toHaveAttribute("data-sliding", "true");
  await back.click();
  await expect(views).toHaveAttribute("data-sliding", "true");
  await expect(last).toBeFocused();
  await expect(last).toBeInViewport({ ratio: 0.98 });
  await page.goForward();
  await expect(back).toBeFocused();
  await expect(views).not.toHaveAttribute("data-sliding", "true");
  await page.goBack();
  await expect(last).toBeFocused();
  await expect(last).toBeInViewport({ ratio: 0.98 });
});

test("room columns become paired switches without losing spatial focus", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1350, height: 900 });
  await page.goto("/examples/home");
  const room = page.getByRole("group", { name: "Room controls" });
  const device = (name: string) => room.getByRole("button", { name });
  const desk = device("Desk lamp");
  await desk.press("Enter");
  await expect(desk).toHaveAttribute("aria-pressed", "true");
  await page.setViewportSize({ width: 820, height: 900 });
  await expect(desk).toBeFocused();
  expect((await room.boundingBox())!.height).toBeLessThan(300);
  const thermostat = device("Thermostat");
  const lamp = device("Floor lamp");
  expect((await lamp.boundingBox())!.y).toBeGreaterThan(
    (await thermostat.boundingBox())!.y,
  );
  await page.keyboard.press("ArrowLeft");
  await expect(thermostat).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(lamp).toBeFocused();
  await page.setViewportSize({ width: 390, height: 800 });
  await expect(lamp).toBeFocused();
  expect((await lamp.boundingBox())!.y).toBeCloseTo(
    (await thermostat.boundingBox())!.y,
    0,
  );
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowDown");
  await expect(desk).toBeFocused();
  await expect(desk).toHaveAttribute("aria-pressed", "true");
});

test("metric tiles retain the selected point and rate through reflow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/examples/analytics");
  const metrics = page.getByRole("group", { name: "Chart metric" });
  const rate = metrics.getByRole("button", { name: "On time" });
  const total = metrics.getByRole("button", { name: "Completed" });
  await page.getByRole("button", { name: "Nov 25, 169 completed" }).click();
  await rate.press("Enter");
  await expect(rate).toHaveAccessibleDescription("94.7%");
  await expect(page.getByRole("status")).toContainText("91.7% on time");
  expect((await total.boundingBox())!.width).toBeCloseTo(
    (await rate.boundingBox())!.width,
    0,
  );
  await page.setViewportSize({ width: 390, height: 800 });
  await expect(rate).toBeFocused();
  expect((await total.boundingBox())!.width).toBeGreaterThan(
    2 * (await rate.boundingBox())!.width,
  );
  await expect(
    page.getByRole("button", { name: "Nov 25, 91.7% on time" }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "28 days" }).click();
  await expect(rate).toHaveAccessibleDescription("94.3%");
  await expect(rate).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("status")).toContainText("94.7% on time");
});

test("the timer and trip selector adapt to their own panel widths", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 820, height: 900 });
  await page.goto("/examples/focus");
  const preset = page.getByRole("button", { name: /Deep work,/ });
  const rest = page.getByRole("button", { name: /Short break,/ });
  await rest.press("Enter");
  expect((await preset.boundingBox())!.width).toBeGreaterThan(
    2 * (await rest.boundingBox())!.width,
  );
  // The wider page splits into panels, leaving the board less room.
  await page.setViewportSize({ width: 1280, height: 900 });
  expect((await preset.boundingBox())!.width).toBeCloseTo(
    (await rest.boundingBox())!.width,
    0,
  );
  await expect(rest).toBeFocused();
  await expect(page.getByRole("timer")).toHaveText("05:00");
  await page.goto("/examples/pack");
  await page.getByRole("checkbox", { name: "Trail shoes" }).check();
  const hills = page.getByRole("button", { name: "Highlands" });
  const sea = page.getByRole("button", { name: "Seaside" });
  await sea.press("Enter");
  await expect(hills).toHaveAccessibleDescription("1 of 5 items packed");
  const square = (await hills.boundingBox())!;
  expect(square.width).toBeCloseTo(square.height, 0);
  await page.setViewportSize({ width: 820, height: 900 });
  const wide = (await hills.boundingBox())!;
  expect(wide.width).toBeGreaterThan(2 * wide.height);
  await expect(sea).toBeFocused();
  await expect(sea).toHaveAttribute("aria-pressed", "true");
  await expect(hills).toHaveAccessibleDescription("1 of 5 items packed");
  await hills.press("Enter");
  await expect(
    page.getByRole("checkbox", { name: "Trail shoes" }),
  ).toBeChecked();
});

test("tile editing keeps focus, reverses an unpin and leaves the same board on Escape", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/examples/dashboard");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const tile = button("Agenda");
  await tile.press("F2");
  await expect(button("Done editing")).toBeVisible();
  await button("Make Agenda square").click();
  await button("Make Agenda small").click();
  await expect(tile).toHaveAttribute("data-icon-only", "true");
  await tile.press("Alt+ArrowDown");
  await expect(tile).toBeFocused();
  await expect(
    page.locator(".wp-editor .wp-board-tile").first(),
  ).toHaveAccessibleName("Tasks");
  await page.waitForFunction(
    () => !document.querySelector(".wp-views[data-sliding]"),
  );
  const frames = await button("Unpin Agenda").evaluate(async (el) => {
    const face = el.closest(".wp-transition")!;
    const frame = () =>
      face
        .getAnimations()
        .find(
          (a) => a.effect instanceof KeyframeEffect && a.effect.target === face,
        )!;
    (el as HTMLElement).click();
    await new Promise(requestAnimationFrame);
    const out = frame();
    out.pause();
    out.currentTime = 115;
    const matrix = () => new DOMMatrix(getComputedStyle(face).transform).m11;
    const before = matrix();
    const hidden = face.getAttribute("aria-hidden");
    Array.from(document.querySelectorAll("button"))
      .find((b) => b.textContent === "Undo")!
      .click();
    await new Promise(requestAnimationFrame);
    const back = frame();
    back.pause();
    back.currentTime = 0;
    const after = matrix();
    back.finish();
    return { hidden, before, after };
  });
  expect(frames.hidden).toBe("true");
  expect(frames.before).toBeLessThan(1);
  expect(Math.abs(frames.before - frames.after)).toBeLessThan(0.02);
  await expect(tile).toBeVisible();
  await tile.press("Escape");
  await expect(tile).toBeFocused();
  await expect(button("Edit layout")).toBeVisible();
});

test("drag preview displaces neighbors and cancellation leaves no undo step", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/examples/dashboard");
  const board = page.locator(".wp-editor");
  const tile = board.getByRole("button", { name: "Tasks", exact: true });
  await page.getByRole("button", { name: "Edit layout" }).click();
  await board.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await expect(tile).toBeInViewport();
  const source = (await tile.boundingBox())!;
  const dest = (await board.locator("[data-reflow=agenda]").boundingBox())!;
  await page.mouse.move(
    source.x + source.width / 2,
    source.y + source.height / 2,
  );
  await page.mouse.down();
  await page.mouse.move(dest.x + dest.width / 2, dest.y + dest.height / 2, {
    steps: 5,
  });
  await expect(board.locator("[data-dragging]")).toHaveAttribute(
    "data-reflow",
    "tasks",
  );
  await expect
    .poll(
      async () =>
        (await board.locator("[data-reflow=agenda]").boundingBox())!.y,
    )
    .toBeGreaterThan(dest.y + 10);
  const dragged = (await tile.boundingBox())!;
  expect(
    Math.abs(dragged.y + dragged.height / 2 - dest.y - dest.height / 2),
  ).toBeLessThan(4);
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(board.locator("[data-dragging]")).toHaveCount(0);
  await expect(board.locator(".wp-board-tile").first()).toHaveAccessibleName(
    "Agenda",
  );
  await expect(page.getByRole("button", { name: "Undo" })).toBeDisabled();
});

test("hold and drag in one touch from inside the tile artwork", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "Uses the mobile Chromium touch protocol");
  await page.goto("/examples/dashboard");
  const board = page.locator(".wp-editor");
  await board.evaluate((el) => el.scrollIntoView({ block: "center" }));
  const source = (await board.locator("[data-tile=tasks] svg").boundingBox())!;
  const dest = (await board.locator("[data-tile=agenda]").boundingBox())!;
  const session = await page.context().newCDPSession(page);
  const send = (type: "touchStart" | "touchEnd" | "touchMove", step = 0) =>
    session.send("Input.dispatchTouchEvent", {
      type,
      touchPoints:
        type === "touchEnd"
          ? []
          : [
              {
                x: source.x + source.width / 2,
                y:
                  source.y +
                  source.height / 2 +
                  ((dest.y - source.y) * step) / 6,
              },
            ],
    });
  await send("touchStart");
  await expect(board).toHaveAttribute("data-editing", "true");
  for (let step = 1; step <= 5; step++) await send("touchMove", step);
  await expect(board.locator("[data-dragging]")).toHaveAttribute(
    "data-reflow",
    "tasks",
  );
  await send("touchEnd");
  await expect(board.locator(".wp-board-tile").first()).toHaveAccessibleName(
    "Tasks",
  );
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(board.locator(".wp-board-tile").first()).toHaveAccessibleName(
    "Agenda",
  );
  await expect(page.getByRole("button", { name: "Undo" })).toBeDisabled();
});

test("editable docs keep the focused tile and its size across column changes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 950 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/docs/tile-editor");
  const demo = page.locator("[data-component-preview=tile-editor]");
  const button = (name: string) =>
    demo.getByRole("button", { name, exact: true });
  const music = button("Music");
  const columns = () =>
    demo
      .locator(".wp-board-map")
      .evaluate(
        (el) => getComputedStyle(el).gridTemplateColumns.split(" ").length,
      );
  await expect.poll(columns).toBe(6);
  await music.press("F2");
  await button("Resize Music to 1 by 1").click();
  await music.focus();
  await page.setViewportSize({ width: 320, height: 800 });
  await expect.poll(columns).toBe(4);
  await expect(music).toBeFocused();
  await expect(music).toHaveAttribute("data-icon-only", "true");
  await button("Unpin Music").click();
  await expect(music).toHaveCount(0);
  await button("Pin Music").click();
  await expect(music).toBeVisible();
  await expect(music).not.toHaveAttribute("data-icon-only", "true");
});
