const { chromium } = require("@playwright/test"),
  fs = require("fs");
const [tag, ...only] = process.argv.slice(2),
  dest = "quality-results/motion/" + tag;
const inside = tag === "inside-base" || tag === "inside";
if (!inside && !["before", "after", "candidate"].includes(tag))
  throw Error("Unknown capture group");
fs.mkdirSync(dest, { recursive: true });
const steps = {
  messaging: [
    "/Maya Chen",
    "Back",
    "new message",
    "/Maya Chen",
    "Back",
    "Back",
  ],
  people: ["Maya Chen", "Back", "@together", "@what’s new", "@all"],
  photos: ["Open camera roll", "View coast", "Back", "Back"],
  phone: ["Keypad", "Close keypad", "@speed dial", "Add contact", "Back"],
  calendar: [
    "Change view",
    "week",
    "Next week",
    "Change view",
    "day",
    "Change view",
    "month",
    "Next month",
    "Previous month",
    "new event",
    "Back",
  ],
  camera: ["Take photo", "camera roll", "Back"],
  music: ["next"],
  alarms: ["new alarm", "Back"],
  calculator: ["9"],
  notes: ["new note", "Back"],
  settings: ["#Light background"],
  mail: ["Weekend plans", "Back"],
  browser: ["Using tiles", "Back"],
  store: ["Pin alarms"],
  games: ["Point for blue"],
  maps: ["station", "Back"],
  wallet: ["Add stamp"],
  office: ["New document", "Back"],
  data_sense: [],
};
if (inside) {
  steps.people.push("Maya Chen", "message", "Back", "phone", "Back", "Back");
  steps.alarms = ["new alarm", "/^Time", "Back", "Back", "/Morning", "Back"];
  steps.notes.push("/Field notes", "Back");
  steps.office.push("/Field notes", "Back");
  steps.calendar.push("new event", "/^Date", "Back", "/^Time", "Back", "Back");
  steps.phone.push("@history");
}
(async () => {
  const browser = await chromium.launch();
  try {
    for (let [name, actions] of Object.entries(steps)) {
      if (only.length && !only.includes(name)) continue;
      const p = await browser.newPage({
        viewport: { width: 360, height: 652 },
      });
      p.setDefaultTimeout(2100);
      try {
        if (inside)
          await p.addInitScript(() => {
            localStorage.setItem(
              "pane.launcher.v1.records",
              JSON.stringify([
                {
                  id: "notes/study",
                  title: "Field notes",
                  text: "A walk by the lake",
                  when: Date.now(),
                  enabled: true,
                },
                {
                  id: "alarms/study",
                  title: "Morning",
                  text: "",
                  when: Date.now(),
                  enabled: false,
                },
              ]),
            );
          });
        await p.goto(
          "file://" +
            process.cwd() +
            "/quality-results/launcher/" +
            (tag === "inside-base"
              ? "Pane-Home-0.3.5/"
              : tag === "before"
                ? "Pane-Home-0.3.3/"
                : "") +
            "Pane-Launcher.html",
          { timeout: 12000 },
        );
        const wait = (n) => p.waitForTimeout(n),
          btn = (n) =>
            n.startsWith("#")
              ? p.getByText(n.slice(1), { exact: true })
              : p
                  .getByRole(n.startsWith("@") ? "tab" : "button", {
                    name: n.startsWith("/")
                      ? new RegExp(n.slice(1))
                      : n.replace(/^@/, ""),
                    exact: true,
                  })
                  .first();
        await wait(480);
        const session = await p.context().newCDPSession(p);
        let current;
        session.on("Page.screencastFrame", (f) => {
          session
            .send("Page.screencastFrameAck", { sessionId: f.sessionId })
            .catch(() => {});
          current?.push([f.metadata.timestamp * 1000, f.data]);
        });
        await session.send("Page.startScreencast", {
          format: "jpeg",
          quality: 87,
          everyNthFrame: 1,
        });
        let idx = 0;
        async function record(action, ms = 910, id = name + "-" + idx++) {
          let el = btn(action);
          await el.waitFor({ state: "visible" });
          await el.scrollIntoViewIfNeeded();
          await wait(90);
          let first = await p.screenshot({ type: "jpeg", quality: 88 });
          current = [];
          let t = await el.evaluate((e) => {
            let t = Date.now();
            e.click();
            return t;
          });
          await wait(ms);
          const frames = current;
          current = null;
          frames.push([
            t + ms,
            (await p.screenshot({ type: "jpeg", quality: 87 })).toString(
              "base64",
            ),
          ]);
          let items = [
            [-120, first.toString("base64")],
            ...frames
              .filter(([time]) => time >= t)
              .map(([time, d]) => [Math.round(time - t), d]),
          ];
          fs.writeFileSync(
            dest + "/" + id + ".json",
            JSON.stringify({ name, action, items }),
          );
          console.log(id, action, items.length);
        }
        let title = name.replace("_", " "),
          launch = "Open " + title;
        if (!(await btn(launch).isVisible())) {
          if (name === "alarms") await record("All apps", 780, "apps");
          else {
            await btn("All apps").click();
            await wait(750);
          }
          await p.getByRole("searchbox").fill(title);
          await wait(240);
        }
        await record(launch, 1650);
        for (const a of actions) await record(a, 1050);
        if (name !== "store") await record("Start", 1450);
      } catch (e) {
        process.exitCode = 1;
        console.error(
          name,
          e.message.slice(0, 175),
          await p
            .locator("button:visible")
            .evaluateAll((es) =>
              es
                .map(
                  (e) =>
                    e.getAttribute("aria-label") || e.textContent.slice(0, 14),
                )
                .slice(-16),
            ),
        );
      } finally {
        await p.close();
      }
    }
  } finally {
    await browser.close();
  }
})();
