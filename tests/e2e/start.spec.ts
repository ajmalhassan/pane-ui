import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("Back aligns with the first line of the Start app title, including wrapped titles", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?app=phone");
  const heading = page.getByRole("heading", { name: "my first phone" });
  const back = page.getByRole("button", { name: "Back to board" });
  await expect(heading).toBeVisible();
  for (const width of [1320, 390, 320]) {
    await page.setViewportSize({ width, height: 820 });
    const center = await heading.evaluate((title) => {
      // An inline box one x-height tall sits on the first text baseline.
      const probe = document.createElement("span");
      probe.style.cssText =
        "display:inline-block;width:0;height:1ex;vertical-align:baseline";
      title.prepend(probe);
      const rect = probe.getBoundingClientRect();
      probe.remove();
      return rect.y + rect.height / 2;
    });
    const ring = await back.locator("svg").boundingBox();
    expect(
      Math.abs(ring!.y + ring!.height / 2 - center),
      String(width),
    ).toBeLessThan(1);
  }
});

for (const reducedMotion of ["reduce", "no-preference"] as const) {
  test(`Start screen opens and retraces app navigation (${reducedMotion})`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    await page.goto("/");
    const music = page.getByRole("link", { name: "Open music", exact: true });
    await music.click();
    await expect(page).toHaveURL(/app=music/);
    await expect(
      page.getByRole("heading", { name: "music", exact: true }),
    ).toBeFocused();
    await expect(
      page.getByRole("link", { name: /Listen on YouTube/ }),
    ).toHaveAttribute("href", "https://www.youtube.com/watch?v=eE9tV1WGTgE");
    await page.getByRole("button", { name: "Back to board" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(music).toBeFocused();
    await page.getByRole("link", { name: "Open people", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "people", exact: true }),
    ).toBeFocused();
    await page.goBack();
    await expect(music).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Open people", exact: true }),
    ).toBeFocused();
    await page.goForward();
    await expect(
      page.getByRole("heading", { name: "people", exact: true }),
    ).toBeFocused();
  });
}
test("Direct music URL and small-screen accessibility", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?app=music");
  await expect(
    page.getByRole("heading", { name: "music", exact: true }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Back to board" }).click();
  await expect(
    page.getByRole("link", { name: "Open music", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(results.violations).toEqual([]);
  await page
    .getByRole("link", { name: "Open components", exact: true })
    .click();
  await expect(page.getByRole("switch", { name: "Quiet hours" })).toBeVisible();
});

test("Start opens the launcher and offers the correct setup for each SDK", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (command: string) => {
          if (command.includes("react-native"))
            throw new Error("Clipboard disabled");
          document.documentElement.dataset.copied = command;
        },
      },
    });
  });
  await page.goto("/");
  await expect(page.locator("main h2:visible")).toHaveText([
    "React",
    "React Native",
    "Examples",
    "Tile playground",
  ]);
  const setup = page.getByRole("region", { name: "SDK setup" });
  for (const name of ["React", "React Native"]) {
    const project = name === "React" ? "web" : "native";
    await expect(
      setup.getByRole("link", { name: name + " starter" }),
    ).toHaveAttribute(
      "href",
      "https://github.com/ajmalhassan/pane-ui/tree/main/starters/" + project,
    );
    await page.getByRole("link", { name, exact: true }).click();
    await expect(
      setup.getByRole("heading", { name, exact: true }),
    ).toBeInViewport();
  }
  await setup.getByRole("button", { name: "Copy React setup" }).click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-copied",
    "npm i @pane-ui/react@alpha",
  );
  await expect(setup.getByText("Copied", { exact: true })).toBeVisible();
  await setup.getByRole("button", { name: "Copy React Native setup" }).click();
  await expect(setup.getByText("Select the command to copy it.")).toBeVisible();
  await expect(
    setup.getByText("npm i @pane-ui/react-native@alpha", { exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Open full launcher" }).click();
  await expect(page).toHaveURL(/\/phone\/launcher$/);
  await expect(
    page.getByRole("button", { name: "All apps", exact: true }),
  ).toBeVisible();
});

test("The landing demo runs the real launcher at the selected speed without changing the saved launcher", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem("pane.launcher.v1.accent", "violet"),
  );
  await page.goto("/");
  const demo = page.getByRole("region", { name: "Interactive launcher" });
  const phone = demo.getByRole("button", { name: "Open people", exact: true });
  const slow = demo.getByRole("button", { name: "0.5× speed" });
  await slow.click();
  await expect(slow).toHaveAttribute("aria-pressed", "true");
  await phone.click();
  await expect
    .poll(() =>
      demo.evaluate((el) =>
        el
          .getAnimations({ subtree: true })
          .some(
            (animation) =>
              animation.playbackRate === 0.5 &&
              animation.effect?.getTiming().duration === 216,
          ),
      ),
    )
    .toBeTruthy();
  await expect(
    demo.getByRole("heading", { name: "people", exact: true }),
  ).toBeVisible();
  await demo.getByRole("button", { name: "Back", exact: true }).click();
  await expect(phone).toBeFocused();
  await demo.getByRole("button", { name: "Turn off motion" }).click();
  await demo.getByRole("button", { name: "All apps", exact: true }).click();
  await expect(demo.getByRole("searchbox")).toBeVisible();
  await demo.getByRole("button", { name: "Back to tiles" }).click();
  await expect(phone).toBeVisible();
  expect(
    await page.evaluate(() => [
      localStorage.getItem("pane.launcher.v1.accent"),
      localStorage.getItem("pane.launcher.v1.quiet"),
    ]),
  ).toEqual(["violet", null]);
  await page
    .getByRole("link", { name: "Tile playground", exact: true })
    .click();
  const people = page.getByRole("link", { name: "Open people" });
  await expect(people).toBeInViewport();
  const scroll = await page.evaluate(() => window.scrollY);
  await people.click();
  await page.getByRole("button", { name: "Back to board" }).click();
  await expect(people).toBeFocused();
  expect(await page.evaluate(() => window.scrollY)).toBeCloseTo(scroll, 0);
});

test("Start has a single launcher and useful direct destinations", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      name: "Windows Phone UI for React",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByRole("tab")).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Open docs", exact: true }),
  ).toHaveAttribute("href", "/docs/installation");
  await expect(
    page.getByRole("link", { name: "Open examples", exact: true }),
  ).toHaveAttribute("href", "/examples");
  await expect(page.getByRole("progressbar")).toHaveCount(0);
  for (const width of [320, 390, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.getByRole("link", { name: /GitHub/ })).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Docs ↗", exact: true }),
    ).toBeVisible();
    const peopleBox = await page
      .getByRole("link", { name: "Open people", exact: true })
      .boundingBox();
    const musicBox = await page
      .getByRole("link", { name: "Open music", exact: true })
      .boundingBox();
    const photosBox = await page
      .getByRole("link", { name: "Open photos", exact: true })
      .boundingBox();
    expect(Math.abs(peopleBox!.width - peopleBox!.height)).toBeLessThan(2);
    expect(Math.abs(musicBox!.width - photosBox!.width)).toBeLessThan(2);
    expect(Math.abs(musicBox!.height - photosBox!.height)).toBeLessThan(2);

    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
  }
  await page
    .getByRole("link", { name: "Open components", exact: true })
    .click();
  const quiet = page.getByRole("switch", { name: "Quiet hours" });
  await expect(quiet).toBeChecked();
  await quiet.focus();
  await page.keyboard.press("Space");
  await expect(quiet).not.toBeChecked();
  const slider = page.getByRole("slider", { name: "Sound level" });
  await slider.focus();
  await page.keyboard.press("ArrowRight");
  await expect(slider).toHaveValue("66");
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(results.violations).toEqual([]);
  await page.getByRole("button", { name: "Back to board" }).click();
  const tile = page.getByRole("link", { name: "Open components", exact: true });
  await expect(tile).toBeFocused();
  await tile.click();
  await expect(quiet).not.toBeChecked();
  await expect(slider).toHaveValue("66");
});
test("Deep links return focus and old menu links reach their destinations", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?app=photos");
  await expect(
    page.getByRole("heading", { name: "photos", exact: true }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Back to board" }).click();
  await expect(
    page.getByRole("link", { name: "Open photos", exact: true }),
  ).toBeFocused();
  await page.goto("/?app=docs");
  await expect(page).toHaveURL(/\/docs\/installation$/);
  await page.goto("/?app=examples");
  await expect(page).toHaveURL(/\/examples$/);
});

test("Rapid entrance activation keeps one Back journey", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await page
    .locator('#board .wp-tile-sequence[data-state="entering"]')
    .waitFor();
  const before = await page.evaluate(() => history.length);
  await page.evaluate(() => {
    document
      .querySelector<HTMLAnchorElement>('a[aria-label="Open people"]')!
      .click();
    document
      .querySelector<HTMLAnchorElement>('a[aria-label="Open music"]')!
      .click();
  });
  await expect(
    page.getByRole("heading", { name: "music", exact: true }),
  ).toBeFocused();
  expect(await page.evaluate(() => history.length)).toBe(before + 1);
  await page.getByRole("button", { name: "Back to board" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(
    page.getByRole("link", { name: "Open music", exact: true }),
  ).toBeFocused();
});

test("Old Start URLs redirect and the original landing page lives at About", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/start?app=music");
  await expect(page).toHaveURL(/\/\?app=music$/);
  await expect(
    page.getByRole("heading", { name: "music", exact: true }),
  ).toBeFocused();
  await page.goto("/start");
  await expect(page).toHaveURL(/\/$/);
  await expect(
    page.getByRole("link", { name: "Docs ↗", exact: true }),
  ).toHaveAttribute("href", "/docs");
  await page.getByRole("link", { name: "About Pane UI", exact: true }).click();
  await expect(page).toHaveURL(/\/about$/);
  await expect(
    page.getByRole("heading", { name: /Software that feels alive/ }),
  ).toBeVisible();
});

test("Start defers decorative 3D flips until the entrance wave has settled", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    const samples: number[] = [];
    Object.assign(window, { entranceFlipCounts: samples });
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      const sequence = this.closest(
        '#board .wp-tile-sequence[data-state="entering"]',
      );
      if (
        sequence &&
        this === sequence.querySelector(".wp-tile-sequence-item")
      ) {
        samples.push(
          sequence.getAnimations({ subtree: true }).filter((animation) => {
            const target = (animation.effect as KeyframeEffect | null)?.target;
            return (
              target instanceof Element &&
              !!target.closest("[data-flip-artwork]")
            );
          }).length,
        );
      }
      return animate.call(this, frames, options);
    };
  });
  await page.goto("/");
  const sequence = page.locator("#board .wp-tile-sequence");
  await expect(sequence).toHaveAttribute("data-state", "entered");
  const activeFlips = () =>
    sequence.evaluate(
      (root) =>
        root.getAnimations({ subtree: true }).filter((animation) => {
          const target = (animation.effect as KeyframeEffect | null)?.target;
          return (
            target instanceof Element && !!target.closest("[data-flip-artwork]")
          );
        }).length,
    );
  expect(await activeFlips()).toBe(10);
  await page.getByRole("link", { name: "Open people", exact: true }).click();
  await page.getByRole("button", { name: "Back to board" }).click();
  await expect(sequence).toHaveAttribute("data-state", "entered");
  expect(
    await page.evaluate(
      () =>
        (window as unknown as { entranceFlipCounts: number[] })
          .entranceFlipCounts,
    ),
  ).toEqual([0, 0]);
  await expect(sequence).toHaveAttribute("data-mode", "start");
  expect(
    await sequence.evaluate((root) =>
      Array.from(root.querySelectorAll(".wp-tile-sequence-item")).every(
        (child) => getComputedStyle(child).willChange === "auto",
      ),
    ),
  ).toBe(true);
  expect(await activeFlips()).toBe(10);
  await page.getByRole("button", { name: "Pause tile flips" }).click();
  expect(
    await sequence.evaluate((root) =>
      root
        .getAnimations({ subtree: true })
        .every((animation) => animation.playState === "paused"),
    ),
  ).toBe(true);
});

test("Start saves an edited arrangement and still retraces a pinned link", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const link = (name: string) =>
    page.getByRole("link", { name: "Open " + name, exact: true });
  await link("music").press("F2");
  await expect(button("music")).toBeFocused();
  await button("Make music square").click();
  await button("music").press("Alt+ArrowLeft");
  await button("Pin tiles").click();
  await button("Pin Airwaves").click();
  await expect(button("Airwaves")).toBeFocused();
  await button("Airwaves").press("Escape");
  await expect(link("Airwaves")).toHaveAttribute("href", "/examples/airwaves");
  await page.reload();
  await expect(link("Airwaves")).toBeVisible();
  await expect(page.locator(".wp-editor a").nth(2)).toHaveAccessibleName(
    "Open music",
  );
  const music = (await link("music").boundingBox())!;
  expect(Math.abs(music.width - music.height)).toBeLessThan(2);
  await link("music").click();
  await button("Back to board").click();
  await expect(link("music")).toBeFocused();
  await page
    .locator("#board")
    .getByRole("button", { name: "Edit tiles" })
    .click();
  await button("Reset board").click();
  await button("Done").click();
  await expect(link("Airwaves")).toHaveCount(0);
  await page.reload();
  await expect(page.locator(".wp-editor a")).toHaveCount(11);
});

test("pin an example from its own page and remove it from Start", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/examples/focus");
  await page.getByRole("button", { name: "Pin to board", exact: true }).click();
  await page.getByRole("link", { name: "View board →" }).click();
  const link = page.getByRole("link", { name: "Open Focus timer" });
  await expect(link).toHaveAttribute("href", "/examples/focus");
  await link.click();
  await page.getByRole("button", { name: "Unpin from board" }).click();
  await page.goto("/");
  await expect(page.locator(".wp-editor a")).toHaveCount(11);
  await expect(link).toHaveCount(0);
});

test("Start drags between sections without launching or losing the held tile", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  await expect(page.locator("#board .wp-tile-sequence")).toHaveAttribute(
    "data-state",
    "entered",
  );
  const tile = page.locator("[data-tile=people]");
  await tile.scrollIntoViewIfNeeded();
  const source = (await tile.boundingBox())!;
  const target = (await page.locator("[data-tile=docs]").boundingBox())!;
  await page.mouse.move(source.x + 20, source.y + 20);
  await page.mouse.down();
  await expect(tile).toHaveAttribute("role", "button");
  await page.mouse.move(target.x + 40, target.y + 40, { steps: 10 });
  await expect(
    page.locator(".wp-board-group").last().locator("[data-dragging]"),
  ).toHaveCount(1);
  await page.mouse.up();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await expect(
    page.locator(".wp-board-group").last().locator("a").first(),
  ).toHaveAccessibleName("Open people");
  await expect(page).toHaveURL(/\/$/);
  await tile.click();
  await page.getByRole("button", { name: "Back to board" }).click();
  await expect(tile).toBeFocused();
});

test("Start editor offers every example once and keeps links inert during editing", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 840 });
  await page.goto("/");
  await page
    .locator("#board")
    .getByRole("button", { name: "Edit tiles" })
    .click();
  const board = page.getByRole("group", { name: "Board tiles" });
  await expect(board.getByRole("link")).toHaveCount(0);
  await board
    .getByRole("button", { name: "music", exact: true })
    .press("Enter");
  await expect(page).toHaveURL(/\/$/);
  await expect(
    board.getByRole("button", { name: "Make music square" }),
  ).toBeVisible();
  const violations = async () =>
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze()
    ).violations.map((v) => v.id);
  expect(await violations()).toEqual([]);
  await page.getByRole("button", { name: "Pin tiles" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: /^Pin / })).toHaveCount(17);
  expect(await violations()).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("button", { name: "Pin tiles" })).toBeFocused();
});

test("Start reloads changes made in another tab without closing the open app", async ({
  page,
  context,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?app=components");
  const toggle = page.getByRole("switch", { name: "Quiet hours" });
  await toggle.click();
  const second = await context.newPage();
  await second.goto("/examples/airwaves");
  await second
    .getByRole("button", { name: "Pin to board", exact: true })
    .click();
  await expect(
    second.getByRole("button", { name: "Unpin from board" }),
  ).toBeVisible();
  await second.close();
  await expect(toggle).not.toBeChecked();
  await page.getByRole("button", { name: "Back to board" }).click();
  await expect(
    page.getByRole("link", { name: "Open Airwaves" }),
  ).toHaveAttribute("href", "/examples/airwaves");
});

test("an empty Start still returns from a deep link and can be rebuilt", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("pane-ui-start-v1", "[]"));
  await page.goto("/?app=music");
  await page.getByRole("button", { name: "Back to board" }).click();
  await expect(
    page.locator("#board").getByRole("button", { name: "Edit tiles" }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Pin your first tile" }).click();
  await page.getByRole("button", { name: "Pin music", exact: true }).click();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await page.getByRole("link", { name: "Open music", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "music", exact: true }),
  ).toBeFocused();
});

test("a sustained touch carries a tile across groups without scrolling or launching", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "Uses the mobile Chromium touch protocol");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const board = page.locator(".wp-editor");
  await board.evaluate((node) => node.scrollIntoView({ block: "center" }));
  const top = await page.evaluate(() => window.scrollY);
  const from = (await board.locator("[data-tile=people]").boundingBox())!;
  const to = (await board.locator("[data-tile=docs]").boundingBox())!;
  const session = await page.context().newCDPSession(page);
  const move = (step: number) =>
    session.send("Input.dispatchTouchEvent", {
      type: step === 0 ? "touchStart" : "touchMove",
      touchPoints: [
        {
          x: from.x + 32 + ((to.x - from.x) * step) / 15,
          y: from.y + 32 + ((to.y - from.y + 24) * step) / 15,
        },
      ],
    });
  await move(0);
  await expect(board).toHaveAttribute("data-editing", "true");
  for (let step = 1; step <= 15; step++) await move(step);
  const second = board.locator(".wp-board-group").last();
  await expect(second.locator("[data-dragging]")).toHaveAttribute(
    "data-reflow",
    "people",
  );
  await session.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await expect(second.locator("[data-tile]").first()).toHaveAttribute(
    "data-tile",
    "people",
  );
  await expect(board.locator("[data-dragging]")).toHaveCount(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(top);
  await expect(page).toHaveURL(/\/$/);
  await page.reload();
  await expect(second.locator("a").first()).toHaveAccessibleName("Open people");
});

test("Start exposes direct pinning, persistent color and a single editing bar", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const picker = page.getByRole("dialog", { name: "Pin to board" });
  await expect(page.locator("time")).toHaveText(/\d\d:\d\d/);
  await button("Color").click();
  await button("violet").click();
  await expect(page.locator("[data-accent=violet]").first()).toBeVisible();
  await button("Pin tiles").click();
  await expect(picker.getByRole("button", { name: "Close" })).toBeInViewport();
  await button("Close").click();
  await expect(button("Pin tiles")).toBeFocused();
  await expect(
    page.locator("#board").getByRole("button", { name: "Edit tiles" }),
  ).toBeVisible();
  await button("Pin Smart home to board").click();
  const pinned = button("Smart home");
  await expect(pinned).toBeFocused();
  const commands = page.getByRole("group", { name: "Arrange tiles" });
  await expect(commands).toBeVisible();
  await expect(page.getByRole("button", { name: /^Done/ })).toHaveCount(1);
  await expect(
    page.locator("#board").getByRole("button", { name: "Edit tiles" }),
  ).toHaveCount(0);
  const box = (await pinned.boundingBox())!;
  expect(box.y + box.height).toBeLessThan((await commands.boundingBox())!.y);
  await button("Done").click();
  await page.reload();
  await button("Color").click();
  await expect(button("violet")).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await button("Find Smart home on board").click();
  await expect(
    page.getByRole("link", { name: "Open Smart home" }),
  ).toBeFocused();
  await expect(page.locator(".wp-board")).toHaveAttribute(
    "data-joined",
    "true",
  );
});

test("extra pins fill a single row on desktop and follow the board width on phones", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1280, height: 950 });
  await page.goto("/");
  await page.getByRole("button", { name: "Pin tiles", exact: true }).click();
  for (const name of [
    "Airwaves",
    "Smart home",
    "Studio Nila",
    "Pocket Beats",
  ]) {
    await page
      .getByRole("button", { name: "Pin " + name, exact: true })
      .click();
    await expect(page.getByRole("button", { name, exact: true })).toBeFocused();
    if (name !== "Pocket Beats")
      await page
        .getByRole("button", { name: "Pin tiles", exact: true })
        .click();
  }
  await page.getByRole("button", { name: "Done", exact: true }).click();
  const box = async (name: string) =>
    (await page
      .getByRole("link", { name: "Open " + name, exact: true })
      .boundingBox())!;
  for (const width of [1280, 390, 1024]) {
    await page.setViewportSize({ width, height: 950 });
    const first = await box("Airwaves"),
      last = await box("Pocket Beats"),
      people = await box("people");
    expect(first.x).toBeCloseTo(people.x, 0);
    expect(first.width).toBeCloseTo(people.width, 0);
    if (width === 390) {
      expect(last.y).toBeGreaterThan(first.y);
      expect(last.x).toBeCloseTo(first.x, 0);
    } else {
      expect(last.y).toBeCloseTo(first.y, 0);
      expect(last.x).toBeCloseTo((await box("docs")).x, 0);
    }
  }
});

test("mobile visitors can reach the phone and its source from the first view", async ({
  page,
}) => {
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 740 });
    await page.goto("/");
    const demo = page.getByRole("link", {
      name: "Try the launcher",
      exact: true,
    });
    await expect(demo).toBeInViewport();
    await demo.click();
    await expect(page).toHaveURL(/\/phone\/launcher$/);
    const source = page.getByRole("link", { name: "View source on GitHub" });
    await expect(source).toBeInViewport();
    await expect(source).toHaveAttribute(
      "href",
      "https://github.com/ajmalhassan/pane-ui",
    );
    await expect(
      page.getByRole("button", { name: "Open people", exact: true }),
    ).toBeInViewport();
    await expect(page.locator(".wp-phone-nav")).toBeInViewport({ ratio: 0.99 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  }
});
