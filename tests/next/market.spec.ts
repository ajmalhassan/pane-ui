import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const loaf = (page: Page) =>
  page.getByRole("link", { name: /Country sourdough/ });
const cart = (page: Page) => page.getByRole("link", { name: /^Cart/ });
const submit = (page: Page) =>
  page.getByRole("button", { name: /Place demo order/ });
const search = (page: Page) => page.getByRole("searchbox");

test.describe("server HTML", () => {
  test.use({ javaScriptEnabled: false });
  test("filtered catalogue and prebuilt product are readable and linked", async ({
    page,
  }) => {
    await page.goto("/?q=sour&aisle=Bakery");
    await expect(search(page)).toHaveValue("sour");
    await expect(page.getByRole("article")).toHaveCount(1);
    await loaf(page).click();
    await expect(
      page.getByRole("heading", { name: "Country sourdough" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Back to groceries" }),
    ).toHaveAttribute("href", "/");
  });
});

test("keyboard navigation returns to the product in the filtered panel", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 760 });
  await page.goto("/");
  await search(page).fill("absent");
  await page.getByRole("button", { name: "Show all groceries" }).press("Enter");
  await expect(search(page)).toBeFocused();
  const tab = page.getByRole("tab", { name: "All groceries" });
  await tab.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Bakery" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await search(page).fill("sour");
  await expect(page).toHaveURL(/q=sour&aisle=Bakery/);
  const start = page.url();
  const header = await page.locator("header").elementHandle();
  for (const native of [false, true]) {
    await loaf(page).press("Enter");
    const back = page.getByRole("link", { name: "Back to groceries" });
    await expect(back).toHaveCount(1);
    await expect(back).toHaveAttribute("href", "/?q=sour&aisle=Bakery");
    if (native) await page.goBack();
    else await back.press("Enter");
    await expect(page).toHaveURL(start);
    await expect(loaf(page)).toBeFocused();
    await expect(loaf(page)).toBeInViewport();
    await expect(search(page)).toHaveValue("sour");
    expect(await header!.evaluate((el) => el.isConnected)).toBe(true);
  }
});

test("App Router plays the opposite slide on return and honors reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      if (
        this.querySelector("[data-product=sourdough]") &&
        this.parentElement?.matches("[data-mode=layered]") &&
        Array.isArray(args[0])
      ) {
        const [from, to] = args[0];
        if (String(to.transform).includes("rotateY(-88deg)"))
          document.body.dataset.departure = String(to.transform);
        if (
          document.body.dataset.departure &&
          String(from.transform).includes("rotateY(")
        )
          document.body.dataset.returnFrame = String(from.transform);
      }
      if (this.matches("main > [data-preset=slide]")) {
        const frames = args[0];
        if (Array.isArray(frames))
          document.body.dataset.slides =
            (document.body.dataset.slides || "") + frames[0].transform;
      }
      return animate.apply(this, args);
    };
  });
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: /Add Country sourdough/ }),
  ).toBeEnabled();
  await loaf(page).click();
  const back = page.getByRole("link", { name: "Back to groceries" });
  await expect(back).toBeVisible();
  await expect(page.locator("body")).toHaveAttribute(
    "data-slides",
    "translateX(48px)",
  );
  await back.click();
  await expect(loaf(page)).toBeFocused();
  await expect(page.locator("body")).toHaveAttribute(
    "data-slides",
    "translateX(48px)translateX(-48px)",
  );
  await expect(page.locator("body")).toHaveAttribute(
    "data-departure",
    /rotateY\(-88deg\)/,
  );
  expect(await page.locator("body").getAttribute("data-return-frame")).toEqual(
    await page.locator("body").getAttribute("data-departure"),
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await loaf(page).click();
  await expect(back).toBeVisible();
  await expect(page.locator("body")).toHaveAttribute(
    "data-slides",
    "translateX(48px)translateX(-48px)",
  );
});

async function inspect(page: Page, label: string) {
  await expect(page).toHaveTitle(/Plum Market/);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    violations.map((v) => [v.id, v.nodes.map((node) => node.target)]),
    label,
  ).toEqual([]);
  await page.screenshot({
    path: test.info().outputPath(label + ".png"),
    fullPage: true,
  });
  await page.setViewportSize({ width: 320, height: 800 });
  await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const clipped = [
            ...document.querySelectorAll(
              "a,p,button,h1,h2,span,label,article,header,fieldset",
            ),
          ].filter(
            (el) => el.clientWidth > 1 && el.scrollWidth > el.clientWidth + 2,
          );
          return [
            document.documentElement.scrollWidth,
            ...clipped.map((el) => el.textContent?.slice(0, 40)),
          ];
        }),
      { message: label },
    )
    .toEqual([320]);
  await page.screenshot({
    path: test.info().outputPath(label + "-large.png"),
    fullPage: true,
  });
  await page.evaluate(() => (document.documentElement.style.fontSize = ""));
  await page.setViewportSize({ width: 1360, height: 900 });
}

test("checkout recovers from missing fields, an out-of-area ZIP and a stock change", async ({
  page,
  browserName,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  const audit = async (label: string) => {
    if (browserName === "chromium") await inspect(page, label);
  };
  await page.setViewportSize(
    browserName === "chromium"
      ? { width: 1360, height: 900 }
      : { width: 320, height: 760 },
  );
  await page.goto("/");
  await expect(cart(page)).toHaveCSS("background-color", "rgb(200, 166, 255)");
  await audit("home");
  await loaf(page).click();
  const add = page.getByRole("button", { name: "Add to cart" });
  await expect(add).toBeEnabled();
  await audit("detail");
  await add.press("Enter");
  const plus = page.getByRole("button", { name: /Increase Country/ });
  await expect(plus).toBeFocused();
  await plus.press("Enter");
  await cart(page).click();
  await expect(page.getByRole("heading", { name: "Your cart" })).toBeVisible();
  // A forced reload aborts outstanding Next prefetches in WebKit, which
  // would register as route errors. Wait for those transfers to finish.
  await page.waitForLoadState("networkidle");
  await page.reload();
  await expect(cart(page)).toHaveText(/Cart\s*2/);
  await expect(page.getByText("$13.00").first()).toBeVisible();
  await audit("cart");
  await page.getByRole("link", { name: "Checkout" }).press("Enter");
  await submit(page).press("Enter");
  const name = page.getByLabel(/^Name/);
  const zip = page.getByLabel(/ZIP code/);
  await expect(name).toBeFocused();
  await audit("errors");
  await name.fill("Alex");
  await page.getByLabel(/Street address/).fill("18 Plum St");
  await zip.fill("98101");
  await submit(page).press("Enter");
  const express = page.getByRole("radio", { name: /Express/ });
  await expect(express).toBeFocused();
  await expect(express).toHaveAccessibleDescription(/Choose a delivery window/);
  await page.keyboard.press("ArrowDown");
  await expect(submit(page)).toContainText("$15.99");
  await page.keyboard.press("ArrowDown");
  await expect(submit(page)).toContainText("$13.00");
  await submit(page).press("Enter");
  await expect(zip).toBeFocused();
  await expect(zip).toHaveAccessibleDescription(/97205/);
  await zip.fill("97205");
  await submit(page).press("Enter");
  const fix = page.getByRole("button", { name: "Update quantities" });
  await expect(fix).toBeVisible();
  await expect(submit(page)).toBeDisabled();
  await audit("stock");
  await fix.press("Enter");
  await expect(submit(page)).toBeFocused();
  await expect(submit(page)).toContainText("$6.50");
  await expect(name).toHaveValue("Alex");
  await submit(page).press("Enter");
  await expect(page.getByText("Order confirmed")).toBeVisible();
  await expect(page).toHaveTitle(/Order details/);
  await expect(cart(page)).toHaveText(/Cart\s*0/);
  await audit("receipt");
  const url = page.url();
  await page.waitForLoadState("networkidle");
  await page.reload();
  await expect(page.getByText("Order confirmed")).toBeVisible();
  const raw = await page.evaluate(() => localStorage.getItem("plum-v1")!);
  expect(raw).not.toMatch(/Alex|Plum St|97205/);
  expect(JSON.parse(raw).orders).toEqual([
    expect.objectContaining({ total: 650, window: "flex" }),
  ]);
  await page.getByRole("link", { name: "All orders" }).click();
  const header = await page.locator("header").elementHandle();
  await page.getByRole("link", { name: /Order #/ }).click();
  await expect(page).toHaveURL(url);
  expect(await header!.evaluate((el) => el.isConnected)).toBe(true);
  await page.getByRole("link", { name: "Plum Market home" }).click();
  const recent = page.getByRole("link", {
    name: "Latest receipt, Country sourdough, $6.50",
  });
  await expect(recent).toBeVisible();
  await recent.click();
  await expect(page).toHaveURL(url);
  expect(errors).toEqual([]);
});

test("malformed storage, empty cart and deletion recover without losing focus", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(() =>
    localStorage.setItem("plum-v1", '{"cart":[{"slug":"missing","qty":-1}]}'),
  );
  await page.reload();
  await expect(page.getByText(/Unable to load/)).toBeVisible();
  await page.getByRole("button", { name: /Add Country sourdough/ }).click();
  await cart(page).click();
  await expect(page.getByRole("heading", { name: "Your cart" })).toBeVisible();
  await page
    .getByRole("list", { name: "Groceries" })
    .getByRole("button", { name: /Remove Country/ })
    .press("Enter");
  await expect(
    page.getByRole("link", { name: "Shop groceries" }),
  ).toBeFocused();
  await expect(page.getByText(/Unable to load/)).toHaveCount(0);
});

test("a failed order can be retried without re-entry or double submission", async ({
  page,
}) => {
  await page.goto("/product/sourdough");
  await page.getByRole("button", { name: "Add to cart" }).click();
  await cart(page).click();
  await page.getByRole("link", { name: "Checkout" }).click();
  await page.getByLabel(/^Name/).fill("Alex");
  const street = page.getByLabel(/Street address/);
  await street.fill("18 Plum St");
  await page.getByLabel(/ZIP code/).fill("97205");
  await page.getByRole("radio", { name: /Flexible/ }).check();
  let requests = 0;
  let resume!: () => void;
  const pending = new Promise<void>((resolve) => {
    resume = resolve;
  });
  await page.route("**/checkout", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    requests++;
    if (requests === 1) return route.abort();
    await pending;
    return route.continue();
  });
  await submit(page).click();
  await expect(page.getByText(/Couldn’t reach the store/)).toBeVisible();
  await expect(street).toHaveValue("18 Plum St");
  await expect(cart(page)).toHaveText(/Cart\s*1/);
  await expect(submit(page)).toBeEnabled();
  await submit(page).click();
  try {
    await expect(submit(page)).toHaveAttribute("aria-busy", "true");
    await submit(page).press("Enter");
  } finally {
    resume();
  }
  await expect(page.getByText("Order confirmed")).toBeVisible();
  expect(requests).toBe(2);
});

test("the aisle slide can reverse while live without duplicating accessible products", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: /Add Country sourdough/ }),
  ).toBeEnabled();
  const tabs = page.getByRole("tablist");
  const all = tabs.getByRole("tab", { name: "All groceries" });
  await all.focus();
  // Capture the first frame while both panels are in motion.
  const sample = await tabs.evaluate(async (el) => {
    const bakery = Array.from(
      el.querySelectorAll<HTMLElement>('[role="tab"]'),
    ).find((t) => t.getAttribute("aria-label") === "Bakery")!;
    bakery.click();
    await new Promise(requestAnimationFrame);
    const panels = [
      ...document.querySelectorAll<HTMLElement>(
        '[role="tabpanel"]:not([hidden])',
      ),
    ];
    const visible = panels.filter((p) => !p.inert);
    const moving = panels.filter((p) => p.getAnimations().length > 0);
    const before = {
      total: panels.length,
      exposed: visible.length,
      moving: moving.length,
    };
    el.querySelector<HTMLElement>('[role="tab"]')!.click();
    return before;
  });
  expect(sample).toEqual({ total: 2, exposed: 1, moving: 2 });
  await expect(all).toHaveAttribute("aria-selected", "true");
  await expect(page.locator('[role="tabpanel"]:not([hidden])')).toHaveCount(1);
  await expect(page.getByRole("article")).toHaveCount(16);
  await expect(loaf(page)).toHaveCount(1);
});

test("the catalogue restores the last product after a scrolled return", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 650 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const last = page.getByRole("link", { name: /Chocolate chip cookies/ });
  await expect(
    page.getByRole("button", { name: /Add Chocolate chip cookies/ }),
  ).toBeEnabled();
  await last.scrollIntoViewIfNeeded();
  const y = await page.evaluate(() => scrollY);
  expect(y).toBeGreaterThan(500);
  await last.press("Enter");
  await page.getByRole("link", { name: "Back to groceries" }).click();
  await expect(last).toBeFocused();
  await expect(last).toBeInViewport();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(y, 0);
});

test("Add stays under the pointer and updates the live tile without opening the product", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/");
  const add = page.getByRole("button", { name: /Add Country sourdough/ });
  await expect(add).toBeEnabled();
  const tile = page.getByRole("article").filter({ has: add });
  const before = await tile.boundingBox();
  const button = await add.boundingBox();
  await add.press("Enter");
  const plus = page.getByRole("button", { name: /Increase Country/ });
  await expect(plus).toBeFocused();
  await expect(cart(page)).toHaveAccessibleName("Cart 1, $6.50");
  expect(await plus.boundingBox()).toEqual(button);
  expect(
    await page.getByRole("article").filter({ has: plus }).boundingBox(),
  ).toEqual(before);
  await page.getByRole("button", { name: /Remove Country/ }).press("Enter");
  await expect(add).toBeFocused();
  await expect(cart(page)).toHaveAccessibleName("Cart 0, $0.00");
  await expect(page).toHaveURL("/");
});

test("a pin is a direct destination across reloads and can be removed", async ({
  page,
}) => {
  await page.goto("/");
  await loaf(page).click();
  await page.getByRole("button", { name: "Pin to market" }).click();
  await page.getByRole("link", { name: "Back to groceries" }).click();
  const favorite = page
    .getByRole("group", { name: "Market highlights" })
    .getByRole("link", { name: /Pinned, Country/ });
  await expect(favorite).toHaveAttribute("href", "/product/sourdough");
  await page.waitForLoadState("networkidle");
  await page.reload();
  await expect(favorite).toBeVisible();
  await page.getByRole("tab", { name: "Pinned" }).click();
  await expect(page.getByRole("article")).toHaveCount(1);
  await favorite.click();
  await page.getByRole("button", { name: "Unpin from market" }).click();
  await page.getByRole("link", { name: "Back to groceries" }).click();
  await expect(page.getByText("Nothing pinned yet")).toBeVisible();
  await expect(favorite).toHaveCount(0);
});

test("the cart remains reachable below the hub", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await page.goto("/");
  await page
    .getByRole("button", { name: /Add Chocolate chip cookies/ })
    .click();
  const quick = page.getByRole("link", { name: /View cart .*5.00/ });
  await expect(quick).toBeInViewport();
  await quick.click();
  await expect(page.getByRole("heading", { name: "Your cart" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Groceries" })).toContainText(
    "Chocolate chip cookies",
  );
});
