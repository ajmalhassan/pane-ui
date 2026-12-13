const { chromium } = require("@playwright/test");
const { default: Axe } = require("@axe-core/playwright");
const assert = require("node:assert/strict");
const path = require("node:path");
async function main() {
  const browser = await chromium.launch();
  try {
    for (const [width, scale, motion] of [
      [1280, 1, "no-preference"],
      [320, 1, "reduce"],
      [320, 2, "reduce"],
    ]) {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        reducedMotion: motion,
      });
      const page = await context.newPage();
      const errors = [];
      page.setDefaultTimeout(3500);
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      const label = width + "-" + scale;
      const key = (k) => page.keyboard.press(k);
      const button = (name) =>
        page.getByRole("button", { name, exact: typeof name === "string" });
      const focused = async () =>
        page.evaluate(
          () =>
            document.activeElement.getAttribute("aria-label") ||
            document.activeElement.innerText,
        );
      const advance = async (pattern) => {
        for (let i = 0; i < 9; i++) {
          if (
            pattern.test(await focused()) &&
            (await page.evaluate(
              () => document.activeElement.tagName === "BUTTON",
            ))
          )
            return;
          await key("Tab");
        }
        throw Error("Cannot reach " + pattern);
      };
      async function choose(pattern) {
        await advance(pattern);
        await key("Enter");
      }
      const capture = async (scene) => {
        assert(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        await page.screenshot({
          path: path.join(__dirname, label + "-" + scene + ".png"),
          fullPage: true,
        });
        const { violations } = await new Axe({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze();
        assert.deepEqual(
          violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
          [],
        );
      };
      const dialog = page.getByRole("dialog");
      const closed = () => dialog.waitFor({ state: "hidden" });
      await page.goto("http://127.0.0.1:4199/");
      if (scale === 2)
        await page.addStyleTag({ content: "html{font-size:200%}" });
      await button(/^A01/).waitFor();
      await capture("board");
      await choose(/^A02/);
      await dialog.waitFor();
      // Freeze the opening frame, then close with Escape and compare the
      // outgoing animation before it advances.
      const paused = await dialog.evaluate((node) => {
        const track = node
          .getAnimations({ subtree: true })
          .find((a) =>
            a.effect.getKeyframes().some((k) => k.transform?.includes("scale")),
          );
        if (!track) return null;
        track.pause();
        track.currentTime = 90;
        return Number(getComputedStyle(track.effect.target).opacity);
      });
      if (motion === "reduce") assert.equal(paused, null);
      else assert(paused > 0 && paused < 1);
      await key("Escape");
      if (paused !== null) {
        const resumed = await dialog.evaluate((node) => {
          const track = node
            .getAnimations({ subtree: true })
            .find((a) =>
              a.effect
                .getKeyframes()
                .some(
                  (k) =>
                    k.transform?.includes("scale") ||
                    k.transform?.includes("matrix"),
                ),
            );
          return Number(track.effect.getKeyframes()[0].opacity);
        });
        assert(Math.abs(resumed - paused) < 0.01);
      }
      await closed();
      assert.match(await focused(), /^A02/);
      await key("Enter");
      await choose(/^Reserve A02$/);
      await page.getByText("Just taken").waitFor();
      await advance(/^Choose another locker$/);
      await button("Choose another locker").scrollIntoViewIfNeeded();
      await capture("conflict");
      await choose(/^Choose another locker$/);
      await closed();
      assert.match(await focused(), /^A01/);
      assert(await button(/^A02/).isDisabled());
      await key("Enter");
      await choose(/^Reserve A01$/);
      await closed();
      assert.equal(await focused(), "Change booking");
      await page.getByText("Locker A01", { exact: true }).waitFor();
      await key("Enter");
      await choose(/^Keep A01$/);
      await button("Change booking").waitFor();
      await choose(/^Change booking$/);
      await choose(/^B01/);
      await choose(/^Switch to B01$/);
      await closed();
      assert.equal(await focused(), "Change booking");
      await page.getByText("Locker B01", { exact: true }).waitFor();
      await capture("booking");
      await key("Enter");
      assert(await button(/^B01, Yours/).isDisabled());
      assert(await button(/^A01, Open/).isEnabled());
      await page.reload();
      await button(/^A02, Open/).waitFor();
      assert.deepEqual(errors, []);
      console.log(label, "passed");
      await context.close();
    }
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
