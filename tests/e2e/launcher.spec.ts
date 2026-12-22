import { expect, test, type Page } from "@playwright/test";
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const press = (page: Page, name: string) => button(page, name).click();
async function openApp(page: Page, name: string) {
  await press(page, "All apps");
  await page.getByRole("searchbox").fill(name);
  await press(page, "Open " + name);
}
test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/phone/launcher");
});
test("jump, search, pin, resize and reorder survive reload", async ({
  page,
}) => {
  await press(page, "All apps");
  await press(page, "Jump to a letter");
  await press(page, "Jump to N");
  await page.getByRole("searchbox").fill("notes");
  await press(page, "Pin notes");
  await press(page, "Edit tiles");
  await press(page, "Edit notes");
  await press(page, "wide");
  await press(page, "Move first");
  await press(page, "done");
  await page.reload();
  const tile = button(page, "Open notes");
  await expect(tile).toBeVisible();
  const first = page.locator(".wp-tile-sequence-item").first();
  await expect(first).toContainText("notes");
  expect((await first.boundingBox())!.width).toBeGreaterThan(240);
  await press(page, "Open notes");
  await press(page, "new note");
  await page.getByRole("textbox", { name: "Title" }).fill("dawn");
  await press(page, "save");
  await page.reload();
  await press(page, "Open notes");
  await expect(button(page, "dawn")).toBeVisible();
});
test("shopping list keeps the draft on Back and only outstanding groceries on Start", async ({
  page,
}) => {
  await press(page, "All apps");
  await page.getByRole("searchbox").fill("shop");
  await press(page, "Pin shopping list");
  const tile = button(page, "Open shopping list");
  await tile.click();
  const input = page.getByRole("textbox", { name: "New item" });
  const milk = page.getByRole("checkbox", { name: "milk" });
  await expect(page.getByText("Add your first item below")).toBeVisible();
  await input.fill("   ");
  await expect(button(page, "Add item")).toBeDisabled();
  await input.fill(" milk ");
  await input.press("Enter");
  await input.fill("bread");
  await press(page, "Add item");
  await expect(input).toBeFocused();
  await input.fill("eggs");
  await milk.check();
  await press(page, "Edit milk");
  const title = page.getByLabel("Title", { exact: true });
  await title.fill("cancelled");
  await press(page, "Back");
  await expect(input).toHaveValue("eggs");
  await expect(button(page, "Edit milk")).toBeFocused();
  await press(page, "Edit milk");
  await title.fill("oat milk");
  await press(page, "save");
  await expect(milk).toBeChecked();
  await press(page, "Edit bread");
  await title.fill("unsaved");
  await press(page, "Start");
  await expect(tile).toContainText("1 left");
  await expect(tile).toContainText("bread");
  await expect(tile).not.toContainText("milk");
  await page.reload();
  await expect(tile).toContainText("bread");
  await tile.click();
  await expect(input).toHaveValue("");
  await expect(page.getByRole("checkbox", { name: "oat milk" })).toBeChecked();
  await milk.uncheck();
  await press(page, "Start");
  const live = tile.locator("[data-live-face=turn]");
  await expect(live).toContainText("2 left");
  await expect(live).toContainText("bread");
  await expect(live).toContainText("oat milk");
  await tile.click();
  await press(page, "Edit oat milk");
  await press(page, "delete");
  await expect(milk).toHaveCount(0);
  await page.getByRole("checkbox", { name: "bread" }).check();
  await press(page, "Back");
  await expect(tile).toContainText("all done");
});

test("shopping keeps the checkmark first and the add icon visible with enlarged text", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 526 });
  await openApp(page, "shopping list");
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  const input = page.getByRole("textbox", { name: "New item" });
  await input.fill("Whole wheat bread");
  const add = button(page, "Add item");
  await expect(add).toBeInViewport({ ratio: 1 });
  await expect(add.locator("svg")).toHaveCSS("width", "21px");
  await add.click();
  const box = page.getByRole("checkbox", { name: "Whole wheat bread" });
  const label = page.getByText("Whole wheat bread", { exact: true });
  await expect(box).toBeAttached();
  expect((await box.boundingBox())!.x).toBeLessThan(
    (await label.boundingBox())!.x,
  );
});

test("a real calculator trip returns to the filtered list and Back clears search", async ({
  page,
}) => {
  await openApp(page, "calculator");
  for (const key of ["6", "×", "7", "="]) await press(page, key);
  await expect(page.getByLabel("Result")).toHaveText("42");
  await press(page, "Back");
  await expect(page.getByRole("searchbox")).toHaveValue("calculator");
  await press(page, "Back");
  await expect(page.getByRole("searchbox")).toHaveValue("");
  await press(page, "Back");
  await expect(button(page, "All apps")).toBeVisible();
});
test("camera roll, alarms and calendar retain local changes", async ({
  page,
}) => {
  await openApp(page, "camera");
  await press(page, "Take photo");
  await press(page, "Start");
  await press(page, "Open photos");
  await press(page, "Open camera roll");
  await expect(button(page, "View snapshot 1")).toBeVisible();
  for (const app of ["alarms", "calendar"]) {
    await press(page, "Start");
    await openApp(page, app);
    await press(page, app === "alarms" ? "new alarm" : "new event");
    await page.getByLabel("Title", { exact: true }).fill("morning");
    await press(page, "save");
    await expect(page.getByText("morning", { exact: true })).toBeVisible();
  }
});
test("threads, contacts and phone use local data with no system calls", async ({
  page,
}) => {
  await press(page, "Open people");
  await press(page, "Maya Chen");
  await press(page, "message");
  await page.getByLabel("Message", { exact: true }).fill("hello");
  await press(page, "send");
  await expect(
    page.locator("[data-phone-current]").getByText("hello", { exact: true }),
  ).toBeVisible();
  await press(page, "Start");
  await press(page, "Open phone");
  await press(page, "Keypad");
  for (const n of ["4", "2"]) await press(page, n);
  await press(page, "Add to history");
  await expect(page.getByText("42", { exact: true })).toBeVisible();
});

test("Start dismisses the editor and the alphabet and resets search", async ({
  page,
}) => {
  await press(page, "Edit tiles");
  await press(page, "Edit people");
  await press(page, "Start");
  await expect(button(page, "Open people")).toBeVisible();
  await press(page, "All apps");
  await page.getByRole("searchbox").fill("cal");
  await press(page, "Jump to a letter");
  await press(page, "Start");
  await expect(page.getByRole("group", { name: "Alphabet" })).toBeHidden();
  await press(page, "All apps");
  await expect(page.getByRole("searchbox")).toHaveValue("");
});
test("music controls and appearance survive normal navigation", async ({
  page,
}) => {
  await press(page, "Open music");
  await press(page, "next");
  await expect(page.getByText("coast", { exact: true })).toBeVisible();
  await press(page, "play");
  await press(page, "pause");
  await press(page, "Back");
  await press(page, "Open settings");
  await page.getByText("Light background", { exact: true }).click();
  await press(page, "Start");
  await page.reload();
  await expect(page.locator(".wp-phone-frame")).toHaveAttribute(
    "data-mode",
    "light",
  );
});
test("full-speed heading launch returns to the same tile after a long press edit", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const tile = button(page, "Open messaging");
  await tile.hover();
  await page.mouse.down();
  await page.waitForTimeout(680);
  await page.mouse.up();
  await press(page, "done");
  await tile.click();
  await expect(page.getByRole("heading", { name: "threads" })).toBeVisible();
  await press(page, "Back");
  await expect(tile).toBeFocused();
});

test("classic layout persists, previews local mail and keeps motion off when reduced", async ({
  page,
}) => {
  await press(page, "Open settings");
  await press(page, "Classic layout");
  await page.reload();
  await expect(page.locator("[data-launch-id]")).toHaveCount(19);
  await expect(
    page.locator("[data-pane='start'] [data-live-face]").first(),
  ).toBeVisible();
  expect(
    await page
      .locator("[data-live-face]")
      .evaluateAll(
        (nodes) =>
          nodes.flatMap((n) => n.getAnimations({ subtree: true })).length,
      ),
  ).toBe(0);
  await press(page, "Open mail");
  await expect(button(page, "Weekend plans")).toContainText(
    "Meet at the station at ten.",
  );
  await press(page, "Weekend plans");
  await expect(
    page
      .getByRole("paragraph")
      .filter({ hasText: "Meet at the station at ten." }),
  ).toBeVisible();
  await press(page, "Start");
  await press(page, "Open data sense");
  await expect(
    page.getByRole("paragraph").filter({ hasText: "19 pinned tiles" }),
  ).toBeVisible();
});

test("a live pan keeps its current pose through editing and respects reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const roll = page.locator('[data-live-face="pan"]');
  await roll.scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  expect(
    await roll.evaluate((el) => el.getAnimations({ subtree: true }).length),
  ).toBe(0);
  await expect
    .poll(
      () => roll.evaluate((el) => el.getAnimations({ subtree: true }).length),
      { timeout: 9500, intervals: [100] },
    )
    .toBe(2);
  // Seek into the pan while it is still playing. Only the editor can pause it.
  await roll.evaluate((el) =>
    el.getAnimations({ subtree: true }).forEach((anim) => {
      anim.currentTime = 300;
    }),
  );
  await press(page, "Edit tiles");
  await expect
    .poll(() =>
      roll.evaluate((el) =>
        el.getAnimations({ subtree: true }).map((a) => a.playState),
      ),
    )
    .toEqual(["paused", "paused"]);
  await roll.evaluate((el) =>
    Promise.all(el.getAnimations({ subtree: true }).map((a) => a.ready)).then(
      () => true,
    ),
  );
  const pose = () =>
    roll.evaluate((el) => getComputedStyle(el.firstElementChild!).transform);
  const frozen = await pose();
  expect(frozen).not.toBe("none");
  await page.waitForTimeout(180);
  expect(await pose()).toBe(frozen);
  await press(page, "done");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect
    .poll(() =>
      roll.evaluate((el) => el.getAnimations({ subtree: true }).length),
    )
    .toBe(0);
});
test("whole-tile motion carries the accent and caption together", async ({
  page,
}) => {
  await press(page, "Open settings");
  await press(page, "Classic layout");
  const tile = button(page, "Open notes");
  await expect(tile).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  const face = tile.locator('[data-live-face="turn"] > span').first();
  await expect(face).toContainText("notes");
  const accent = await button(page, "Open messaging").evaluate(
    (el) => getComputedStyle(el).backgroundColor,
  );
  await expect(face.locator(".wp-launch-face")).toHaveCSS(
    "background-color",
    accent,
  );
});

test("held tiles preview, cancel and persist a drop without launching", async ({
  page,
}) => {
  const tile = (id: string) => page.locator('[data-launch-id="' + id + '"]');
  const order = () =>
    page
      .locator("[data-launch-id]")
      .evaluateAll((els) =>
        els.slice(0, 4).map((el) => el.getAttribute("data-launch-id")),
      );
  const start = await tile("people").boundingBox();
  const target = await tile("phone").boundingBox();
  async function lift() {
    await page.mouse.move(start!.x + 40, start!.y + 35);
    await page.mouse.down();
    await expect(button(page, "Edit people")).toBeVisible();
    await page.mouse.move(target!.x + 45, target!.y + 35, { steps: 10 });
    await expect
      .poll(order)
      .toEqual(["people", "phone", "messaging", "camera"]);
  }
  await lift();
  expect(
    await page.evaluate(() => localStorage.getItem("pane.launcher.v1.layout")),
  ).toMatch(/^\[\{"id":"phone"/);
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect.poll(order).toEqual(["phone", "people", "messaging", "camera"]);
  await lift();
  await page.mouse.up();
  await press(page, "done");
  await page.reload();
  await expect.poll(order).toEqual(["people", "phone", "messaging", "camera"]);
  await expect(button(page, "Open people")).toBeVisible();
});

test("a held touch scrolls the board under the tile and cancels cleanly", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Requires Chromium touch injection");
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setTouchEmulationEnabled", { enabled: true });
  const tile = page.locator('[data-launch-id="camera"]');
  const pane = page.locator('[data-pane="start"]');
  const box = await tile.boundingBox();
  const bounds = await pane.boundingBox();
  const x = Math.round(box!.x + box!.width / 2),
    y = Math.round(box!.y + box!.height / 2);
  const bottom = Math.round(bounds!.y + bounds!.height - 12);
  await session.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x, y }],
  });
  await expect(button(page, "Edit camera")).toBeVisible();
  for (let i = 1; i <= 8; i++)
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x, y: Math.round(y + ((bottom - y) * i) / 8) }],
    });
  await expect
    .poll(() => pane.evaluate((el) => el.scrollTop))
    .toBeGreaterThan(20);
  await expect
    .poll(async () =>
      Math.abs((await tile.boundingBox())!.y + box!.height / 2 - bottom),
    )
    .toBeLessThan(3);
  await session.send("Input.dispatchTouchEvent", {
    type: "touchCancel",
    touchPoints: [],
  });
  await expect(page.locator("[data-moving]")).toHaveCount(0);
  await expect(page.locator("[data-launch-id]").nth(3)).toHaveAttribute(
    "data-launch-id",
    "camera",
  );
});

test("Start corner actions cycle size and unpin without launching", async ({
  page,
}) => {
  await button(page, "Open people").hover();
  await page.mouse.down();
  await expect(button(page, "Edit people")).toBeVisible();
  await page.mouse.up();
  const resize = button(page, "Resize people");
  for (const size of ["small", "wide", "large"]) {
    await resize.click();
    await expect(
      page.locator('[data-launch-id="people"]').locator(".."),
    ).toHaveAttribute("data-size", size);
  }
  await press(page, "Unpin people");
  await expect(button(page, "Open people")).toHaveCount(0);
  await expect(button(page, "Open phone")).toBeVisible();
});
test("a folder survives reload, opens an app and can be dissolved", async ({
  page,
}) => {
  await press(page, "Edit tiles");
  await press(page, "Edit people");
  await press(page, "New folder");
  await page.getByLabel("Folder name").fill("friends");
  await press(page, "Add phone");
  await press(page, "Save folder");
  await page.reload();
  await press(page, "Open friends");
  await press(page, "Open phone");
  await expect(button(page, "Keypad")).toBeVisible();
  await press(page, "Back");
  await press(page, "Open friends");
  await press(page, "Edit folder");
  await press(page, "Ungroup");
  await expect(button(page, "Open phone")).toBeVisible();
  await expect(button(page, "Open people")).toBeVisible();
});
test("Start preferences and backup survive reload", async ({ page }) => {
  await press(page, "Open settings");
  await press(page, "Save Start layout");
  await page.getByText("Show more tiles", { exact: true }).click();
  await page.getByText("Hide tile labels", { exact: true }).click();
  await press(page, "Start");
  await page.reload();
  await expect(page.locator(".wp-launch")).toHaveAttribute("data-columns", "6");
  await expect(page.locator(".wp-launch-caption")).toHaveCount(0);
  await press(page, "Open settings");
  await press(page, "Restore saved layout");
  await expect(page.locator(".wp-launch")).toHaveAttribute("data-columns", "4");
  await expect(page.locator(".wp-launch-caption").first()).toBeVisible();
});

test("app actions rename and hide a pin until restored without losing its place", async ({
  page,
}) => {
  await press(page, "All apps");
  await page.getByRole("searchbox").fill("messaging");
  await press(page, "App actions messaging");
  await page.getByLabel("App label").fill("chats");
  await press(page, "Save label");
  await press(page, "Start");
  await expect(button(page, "Open chats")).toBeVisible();
  await page.reload();
  await press(page, "All apps");
  await page.getByRole("searchbox").fill("chats");
  await press(page, "App actions chats");
  await press(page, "Hide app");
  await press(page, "Start");
  await expect(button(page, "Open chats")).toHaveCount(0);
  await press(page, "All apps");
  await press(page, "Hidden apps");
  await press(page, "Show chats");
  await press(page, "Start");
  await expect(page.locator("[data-launch-id]").nth(2)).toHaveAccessibleName(
    "Open chats",
  );
});
test("Start lock protects the layout while search still launches on Enter", async ({
  page,
}) => {
  await press(page, "Open settings");
  await page.getByText("Lock Start layout", { exact: true }).click();
  await press(page, "Start");
  await expect(button(page, "Edit tiles")).toHaveCount(0);
  await press(page, "All apps");
  await page.getByRole("searchbox").fill("calculator");
  await expect(button(page, "Pin calculator")).toHaveCount(0);
  await page.getByRole("searchbox").press("Enter");
  await expect(button(page, "7")).toBeVisible();
});
test("Start background spans cells, and Undo returns the original tile to its exact slot", async ({
  page,
}) => {
  await press(page, "Open settings");
  await page.getByText("Start background", { exact: true }).click();
  await press(page, "Start");
  const a = await page
    .locator('[data-launch-id="phone"] .wp-wallpaper')
    .first()
    .boundingBox();
  const b = await page
    .locator('[data-launch-id="messaging"] .wp-wallpaper')
    .first()
    .boundingBox();
  const grid = await page.locator(".wp-launch-tiles").boundingBox();
  expect(Math.abs(a!.height - grid!.height)).toBeLessThan(1);
  expect(Math.abs(a!.width - grid!.width)).toBeLessThan(1);
  expect(Math.abs(a!.y - b!.y)).toBeLessThan(1);
  await press(page, "Edit tiles");
  await press(page, "Edit camera");
  await press(page, "Unpin");
  await expect(button(page, "Open camera")).toHaveCount(0);
  await press(page, "Undo");
  await expect(page.locator("[data-launch-id]").nth(3)).toHaveAccessibleName(
    "Open camera",
  );
});

test("full-motion reflow animates the neighbor and still lands under the pointer", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const from = page.locator('[data-launch-id="people"]');
  const target = page.locator('[data-launch-id="phone"]');
  const box = (await from.boundingBox())!;
  const dx = box.width * 0.8;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect(button(page, "Edit people")).toBeVisible();
  await page.mouse.move(box.x + box.width / 2 - dx, box.y + box.height / 2);
  await expect(page.locator("[data-launch-id]").first()).toHaveAttribute(
    "data-launch-id",
    "people",
  );
  const moving = await from.boundingBox();
  expect(Math.abs(moving!.x - (box.x - dx))).toBeLessThan(2);
  const frames = await target.evaluate((el) =>
    el
      .parentElement!.getAnimations()
      .flatMap((a) =>
        (a.effect as KeyframeEffect).getKeyframes().map((f) => f.translate),
      ),
  );
  expect(frames.length).toBeGreaterThanOrEqual(2);
  await page.mouse.up();
  await press(page, "done");
  await expect
    .poll(async () => Math.abs((await target.boundingBox())!.x - box.x))
    .toBeLessThan(2);
});

test("preview controls share the phone's pane, theme, and photo caption contrast", async ({
  page,
}) => {
  await press(page, "More colors");
  await press(page, "Use yellow");
  await press(page, "Light");
  await press(page, "Show Start pane");
  await expect(page.locator(".wp-phone-frame")).toHaveAttribute(
    "data-mode",
    "light",
  );
  await expect(
    button(page, "Open people").locator(".wp-launch-caption"),
  ).toHaveCSS("color", "rgb(255, 255, 255)");
  await expect(button(page, "Open phone")).toHaveCSS("color", "rgb(0, 0, 0)");
  await press(page, "Show apps pane");
  await expect(page.getByRole("searchbox")).toBeVisible();
  const controls = page.locator(".wp-launch-list .wp-launch-tools");
  await expect(controls).toHaveCSS("flex-wrap", "nowrap");
  await press(page, "Back to tiles");
  await expect(button(page, "Show Start pane")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await press(page, "Open messaging");
  await press(page, "Search");
  await expect(page.getByRole("searchbox")).toBeFocused();
});

test("phone, calculator and thread commands stay at the bottom, including after sending", async ({
  page,
}) => {
  const verifyBottom = async (control: ReturnType<typeof button>) => {
    const item = await control.boundingBox();
    // The keypad slides over the retained history screen.
    const screen = await control.evaluate((el) => {
      const { y, height } = el
        .closest(".wp-phone-screen")!
        .getBoundingClientRect();
      return { y, height };
    });
    const gap = screen!.y + screen!.height - item!.y - item!.height;
    expect(gap).toBeGreaterThanOrEqual(0);
    expect(gap).toBeLessThan(25);
  };
  await press(page, "Open phone");
  await press(page, "Keypad");
  await verifyBottom(button(page, "Add to history"));
  await press(page, "#");
  await press(page, "Delete digit");
  await expect(page.getByLabel("Number", { exact: true })).toHaveValue("");
  await press(page, "Start");
  await press(page, "Open messaging");
  await page.getByRole("button", { name: /Maya Chen/ }).click();
  const input = page.getByLabel("Message", { exact: true });
  await verifyBottom(input);
  for (let n = 0; n < 6; n++) {
    await input.fill("Local conversation ".repeat(5) + n);
    await input.press("Enter");
  }
  await verifyBottom(input);
  await expect(page.locator("[data-phone-current] p").last()).toBeInViewport();
  await press(page, "Start");
  await openApp(page, "calculator");
  await verifyBottom(button(page, "="));
});
test("calendar creates on a selected date, marks it, navigates back and deletes", async ({
  page,
}) => {
  await press(page, "Open calendar");
  await press(page, "Next month");
  const target = page.getByRole("button", { name: /^[A-Za-z]+ 14, \d{4}$/ });
  const label = await target.getAttribute("aria-label");
  await target.click();
  await press(page, "new event");
  await page.getByLabel("Title", { exact: true }).fill("Afternoon walk");
  await press(page, "save");
  const marked = button(page, label + ", 1 event");
  await expect(marked).toHaveAttribute("aria-pressed", "true");
  await press(page, "Previous month");
  await expect(page.getByText("Afternoon walk")).toHaveCount(0);
  await press(page, "Next month");
  await page.getByText("Afternoon walk", { exact: true }).click();
  await press(page, "delete");
  await expect(target).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("No events")).toBeVisible();
  await press(page, "today");
  await expect(page.locator('button[aria-current="date"]')).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});
test("People keeps a touch swipe that starts on a contact, then accepts a tap", async ({
  page,
  context,
  browserName,
  isMobile,
}) => {
  test.skip(browserName !== "chromium" || !isMobile, "CDP touch input");
  await button(page, "Open people").tap();
  const all = page.getByRole("tab", { name: "all", exact: true });
  const together = page.getByRole("tab", { name: "together" });
  const contact = page
    .getByRole("tabpanel", { name: "all" })
    .getByRole("button")
    .first();
  await expect(contact).toBeVisible();
  const name = (await contact.innerText()).trim();
  const box = (await contact.boundingBox())!;
  const cdp = await context.newCDPSession(page);
  // Real touch gives the child implicit capture before the hub takes over.
  async function swipe(x: number, y: number, dx: number) {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y, id: 1 }],
    });
    for (let i = 1; i <= 8; i++) {
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: x + (dx * i) / 8, y: y + 2, id: 1 }],
      });
    }
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  }
  try {
    await swipe(
      box.x + box.width * 0.8,
      box.y + box.height / 2,
      -box.width * 0.6,
    );
    await expect(together).toHaveAttribute("aria-selected", "true");
    const portrait = page
      .getByRole("tabpanel", { name: "together" })
      .getByRole("button")
      .first();
    const photo = (await portrait.boundingBox())!;
    await swipe(
      photo.x + photo.width / 2,
      photo.y + photo.height / 2,
      box.width * 0.6,
    );
    await expect(all).toHaveAttribute("aria-selected", "true");
    await contact.tap();
    await expect(
      page.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
    await button(page, "Back").tap();
    await expect(all).toHaveAttribute("aria-selected", "true");
  } finally {
    await cdp.detach();
  }
});

test("People headings follow a partial swipe, cancel and settle at the leading edge", async ({
  page,
}) => {
  await press(page, "Open people");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true });
  const box = await page.locator(".wp-phone-hub").boundingBox();
  const left = async (name: string) => (await tab(name).boundingBox())!.x;
  const start = await left("all");
  const next = await left("together");
  const x = box!.x + box!.width * 0.8,
    y = box!.y + box!.height * 0.6;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - box!.width * 0.12, y, { steps: 4 });
  expect(await left("together")).toBeLessThan(next - 2);
  await page.mouse.move(x, y, { steps: 4 });
  await page.mouse.up();
  await expect
    .poll(async () => Math.abs((await left("all")) - start))
    .toBeLessThan(1);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - box!.width * 0.6, y, { steps: 6 });
  await page.mouse.up();
  await expect(tab("together")).toHaveAttribute("aria-selected", "true");
  await expect
    .poll(async () => Math.abs((await left("together")) - start))
    .toBeLessThan(1);
  await tab("together").press("ArrowLeft");
  await expect(tab("all")).toHaveAttribute("aria-selected", "true");
});

test("calendar view menu dismisses before the page and week opens an hourly day", async ({
  page,
}) => {
  await press(page, "Open calendar");
  await press(page, "Change view");
  await press(page, "Back");
  await expect(button(page, "Next month")).toBeVisible();
  await expect(button(page, "week")).toBeHidden();
  await press(page, "Change view");
  await press(page, "week");
  await press(page, "Next week");
  const week = page.getByRole("button", { name: /^[A-Za-z]+ \d+, \d{4}$/ });
  await expect(week).toHaveCount(7);
  await week.first().click();
  await expect(page.getByRole("heading", { name: "monday" })).toBeVisible();
  await expect(page.locator("[data-hour]")).toHaveCount(24);
  await press(page, "Next day");
  await expect(page.getByRole("heading", { name: "tuesday" })).toBeVisible();
  await press(page, "Change view");
  await press(page, "month");
  await expect(button(page, "Previous month")).toBeVisible();
});
test("command labels, calculator memory and closing the keypad work on short screens", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await press(page, "Open phone");
  await press(page, "Command labels");
  await expect(button(page, "Keypad")).toHaveText("Keypad");
  await press(page, "Back");
  await expect(button(page, "Command labels")).toHaveAttribute(
    "aria-expanded",
    "false",
  );
  await press(page, "Keypad");
  await press(page, "Back");
  await expect(button(page, "Add contact")).toBeVisible();
  await press(page, "Start");
  await openApp(page, "calculator");
  for (const key of ["9", "6", "0", "0", "M+", "C", "MR"])
    await press(page, key);
  await expect(page.getByLabel("Result")).toHaveText("9,600");
  const zero = await button(page, "0").boundingBox(),
    one = await button(page, "1").boundingBox();
  expect(zero!.width).toBeGreaterThan(one!.width * 1.9);
  await expect(button(page, "=")).toBeInViewport({ ratio: 1 });
});
test("the newest local thread is first and can be filtered without losing its preview", async ({
  page,
}) => {
  await press(page, "Open messaging");
  await press(page, "new message");
  await press(page, "Sam Rivera");
  await page.getByLabel("Message", { exact: true }).fill("Saturday morning");
  await press(page, "send");
  await press(page, "Start");
  await press(page, "Open messaging");
  await expect(
    page.locator("[data-phone-current] [data-phone-id]").first(),
  ).toContainText("Saturday morning");
  await press(page, "Search threads");
  await page.getByRole("textbox", { name: "Search threads" }).fill("saturday");
  await expect(
    page.locator("[data-phone-current] [data-phone-id]"),
  ).toHaveCount(1);
  await press(page, "Close search");
  await expect(
    page.locator("[data-phone-current] [data-phone-id]"),
  ).toHaveCount(3);
});

test("conversation reveals the body before the title and returns without turning the bar", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  // Collect the actual compositor frames even on a slow or throttled browser.
  await page.evaluate(() => {
    const animate = Element.prototype.animate;
    const runs: { role: string; frames: ComputedKeyframe[]; ms: number }[] = [];
    Object.assign(window, { motionRuns: runs });
    Element.prototype.animate = function (frames, options) {
      const animation = animate.call(this, frames, options);
      const role = this.getAttribute("data-phone-part");
      if (role && animation.effect instanceof KeyframeEffect)
        runs.push({
          role,
          frames: animation.effect.getKeyframes(),
          ms: Number(animation.effect.getTiming().duration),
        });
      return animation;
    };
  });
  await press(page, "Open messaging");
  const name = page.getByRole("button", { name: /Maya Chen/ }).first();
  await expect(
    name.locator("xpath=ancestor::*[@data-phone-page][1]"),
  ).toHaveAttribute("data-state", "entered");
  await name.click();
  const message = page.getByLabel("Message", { exact: true });
  await expect(
    message.locator("xpath=ancestor::*[@data-phone-page][1]"),
  ).toHaveAttribute("data-state", "entered");
  await press(page, "Back");
  await expect(
    name.locator("xpath=ancestor::*[@data-phone-page][1]"),
  ).toHaveAttribute("data-state", "entered");
  const result = await page.evaluate(() => {
    const runs = (
      window as unknown as {
        motionRuns: { role: string; ms: number; frames: ComputedKeyframe[] }[];
      }
    ).motionRuns;
    const reveal = (role: string) =>
      runs
        .find((r) => r.ms === 480 && r.role === role)
        ?.frames.find((f) => Number(f.opacity) > 0)?.computedOffset;
    return {
      title: reveal("title"),
      body: reveal("content"),
      strip: runs
        .filter((r) => r.role === "bar")
        .every((r) =>
          r.frames.every((f) => !String(f.transform).includes("rotateY")),
        ),
      back: runs.some((r) => r.ms === 449 && r.role === "bar"),
    };
  });
  expect(result.body).toBeLessThan(result.title!);
  expect(result.strip).toBe(true);
  expect(result.back).toBe(true);
});

test("launcher applies the collection, pivot and surface entrances to the right pages", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  for (const [app, preset] of [
    ["music", "panorama"],
    ["mail", "pivot-list"],
    ["camera", "surface"],
  ]) {
    await press(page, "Open " + app);
    await expect(
      page.locator(
        '[data-phone-page][data-preset="' + preset + '"][data-state="entered"]',
      ),
    ).toBeVisible();
    await press(page, "Start");
    await expect(
      page.locator('.wp-tile-sequence[data-state="entered"]').first(),
    ).toBeVisible();
  }
});

test("an in-place calendar turn fills its viewport and date picker Back plays out", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.evaluate(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      const animation = animate.call(this, frames, options);
      if (
        this instanceof HTMLElement &&
        this.dataset.preset &&
        this.hasAttribute("data-phone-page")
      ) {
        const { preset, state } = this.dataset;
        document.body.setAttribute(
          "data-run-" + preset + "-" + state,
          String(this.offsetHeight),
        );
      }
      return animation;
    };
  });
  await press(page, "Open calendar");
  await press(page, "Change view");
  await press(page, "week");
  await expect(button(page, "Next week")).toBeVisible();
  for (const direction of ["entering", "exiting"])
    expect(
      Number(
        await page
          .locator("body")
          .getAttribute("data-run-turnstile-" + direction),
      ),
    ).toBeGreaterThan(200);
  await press(page, "new event");
  await page.getByRole("button", { name: /^Date/ }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  expect(
    Number(await page.locator("body").getAttribute("data-run-swivel-exiting")),
  ).toBeGreaterThan(0);
  await expect(button(page, "save")).toBeVisible();
});

test("Start uses icon commands and the alphabet sits above navigation without moving the host", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const footer = page.locator(".wp-launch-start .wp-launch-tools");
  await expect(footer).toHaveText("");
  for (const label of ["Launcher settings", "Edit tiles", "All apps"])
    await expect(button(page, label).locator("svg")).toHaveCount(1);
  await press(page, "All apps");
  const letter = button(page, "Jump to a letter from A");
  await letter.click();
  const panel = page.getByRole("group", { name: "Alphabet" });
  const bounds = await panel.boundingBox();
  const first = await button(page, "Jump to A").boundingBox();
  const last = await button(page, "Close alphabet").boundingBox();
  expect(first!.y - bounds!.y).toBeGreaterThan(bounds!.height * 0.28);
  expect(bounds!.y + bounds!.height - last!.y - last!.height).toBeLessThan(34);
  expect(last!.width).toBeGreaterThanOrEqual(44);
  await expect(button(page, "Jump to Z")).toBeDisabled();
  await press(page, "Close alphabet");
  await expect(letter).toBeFocused();
  await press(page, "Jump to a letter");
  const top = await page.evaluate(() => window.scrollY);
  await press(page, "Jump to M");
  await expect(button(page, "Jump to a letter from M")).toBeFocused();
  const heading = await button(page, "Jump to a letter from M").boundingBox();
  const search = await page.getByRole("searchbox").boundingBox();
  expect(heading!.y).toBeGreaterThanOrEqual(search!.y + search!.height);
  expect(await page.evaluate(() => window.scrollY)).toEqual(top);
  await expect(button(page, "Find messaging")).toHaveCount(0);
  await press(page, "App actions messaging");
  await press(page, "Find on Start");
  await expect(button(page, "Open messaging")).toBeFocused();
});

test("a short All Apps pane scrolls its alphabet and still pins from the row menu", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 400 });
  await press(page, "All apps");
  await press(page, "Jump to a letter");
  await press(page, "Jump to W");
  await press(page, "App actions wallet");
  await press(page, "Pin to Start");
  await expect(button(page, "Open wallet")).toBeFocused();
});

test("weather swipes, retries a sample update and keeps the selected place on Start", async ({
  page,
}) => {
  await press(page, "All apps");
  await page.getByRole("searchbox").fill("weath");
  await press(page, "Pin weather");
  const tile = button(page, "Open weather");
  await tile.click();
  const panel = page.getByRole("tabpanel");
  await expect(panel).toContainText("Showers");
  const box = (await panel.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.8, box.y + 56);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.2, box.y + 56, { steps: 8 });
  await page.mouse.up();
  await expect(panel).toContainText("Tomorrow");
  await press(page, "places");
  // The longer Places panel must not force Now to share its scroll height.
  expect((await panel.boundingBox())!.height).toBeGreaterThan(box.height);
  await press(page, "Remove London");
  await expect(button(page, "View Tokyo")).toBeFocused();
  await press(page, "Add Helsinki");
  await expect(page.getByRole("tab", { name: "now" })).toBeFocused();
  await expect(panel).toContainText("Snow");
  await press(page, "refresh");
  await expect(panel).toContainText("-3°");
  await press(page, "refresh");
  await expect(page.getByText(/Sample feed interrupted/)).toBeVisible();
  await expect(panel).toContainText("-3°");
  await press(page, "Retry");
  await expect(page.getByRole("status")).toBeFocused();
  await expect(panel).toContainText("-4°");
  await press(page, "refresh");
  await press(page, "Start");
  await expect(tile).toContainText("Helsinki");
  await page.reload();
  await expect(tile).toContainText("-4°");
  await tile.click();
  await press(page, "places");
  await expect(button(page, "Add London")).toBeVisible();
  await press(page, "Remove Helsinki");
  await press(page, "View Seattle");
  await expect(panel).toContainText("12°");
  await press(page, "Back");
  await expect(tile).toContainText("Seattle");
});
