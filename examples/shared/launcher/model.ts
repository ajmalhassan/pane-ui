import type { GlyphName } from "@pane-ui/react/icons";
// The Expo asset build copies this resolver with the launcher model.
export function launcherPreset(id: string) {
  if (id === "people") return "hub";
  if (id.startsWith("chat:")) return "drop";
  if (id.startsWith("edit:")) return "sheet";
  if (["music", "office", "games"].includes(id)) return "panorama";
  if (id === "mail") return "pivot-list";
  if (["wallet", "usage", "store", "weather"].includes(id)) return "pivot";
  if (["camera", "maps", "browser"].includes(id)) return "surface";
  return "auto";
}

// Keep the edge policy shared by the web and native launchers.
export function launcherMotion(from: string, to: string) {
  if (from === "start") return "standard";
  if (/^edit:notes[:/]/.test(to)) return "document";
  if (to.startsWith("edit:") || to === "recipients") return "editor";
  if (/^(letter|guide):/.test(to)) return "reader";
  if (to.startsWith("chat:")) return "thread";
  if (/^(phone|place):/.test(to) || (from === "camera" && to === "photos"))
    return "surface";
  return "standard";
}

export function artworkInk({ id }: { id: string }) {
  return id === "photos" || id === "people" || id === "weather"
    ? "#fff"
    : undefined;
}
export const messagePath =
  "M1 2h30v23H15l-8 6v-6H1zM10 8v4h2V8zm10 0v4h2V8zM8 15q8 12 16 0h-2.5q-5.5 7-11 0z";
export const phoneApps = [
  { id: "phone", label: "phone", icon: "phone" },
  { id: "people", label: "people", icon: "users" },
  { id: "messaging", label: "messaging", icon: "chat" },
  { id: "camera", label: "camera", icon: "camera" },
  { id: "calendar", label: "calendar", icon: "calendar-blank" },
  { id: "photos", label: "photos", icon: "image" },
  { id: "music", label: "music", icon: "headphones" },
  { id: "alarms", label: "alarms", icon: "alarm" },
  { id: "calculator", label: "calculator", icon: "calculator" },
  { id: "notes", label: "notes", icon: "notebook" },
  { id: "settings", label: "settings", icon: "gear" },
  { id: "mail", label: "mail", icon: "envelope-simple" },
  { id: "browser", label: "browser", icon: "globe" },
  { id: "store", label: "store", icon: "shopping-bag" },
  { id: "games", label: "games", icon: "game-controller" },
  { id: "maps", label: "maps", icon: "map-trifold" },
  { id: "wallet", label: "wallet", icon: "wallet" },
  { id: "office", label: "office", icon: "file-text" },
  { id: "usage", label: "data sense", icon: "chart-pie-slice" },
  { id: "weather", label: "weather", icon: "lightning" },
  { id: "shopping", label: "shopping list", icon: "list-checks" },
] as const satisfies readonly { id: string; label: string; icon: GlyphName }[];
export type AppId = (typeof phoneApps)[number]["id"];
export const starterPins = (
  [
    "phone",
    "people",
    "messaging",
    "camera",
    "mail",
    "music",
    "settings",
    "photos",
    "calendar",
  ] satisfies AppId[]
).map((id, i) => ({
  id,
  span:
    i < 3
      ? { columns: 2, rows: 2 }
      : i < 7
        ? { columns: 1, rows: 1 }
        : { columns: 4, rows: 2 },
}));
export const keys = [
  "C",
  "MC",
  "MR",
  "M+",
  "⌫",
  "±",
  "%",
  "÷",
  "7",
  "8",
  "9",
  "×",
  "4",
  "5",
  "6",
  "−",
  "1",
  "2",
  "3",
  "+",
  "0",
  ".",
  "=",
];
export function calculate(input: readonly string[]) {
  let current = "0",
    memory = 0,
    left = 0,
    op = "",
    replace = true;
  const format = (n: number) =>
    Number.isFinite(n) ? String(Number(n.toPrecision(12))) : "Error";
  for (const token of input) {
    if (token === "C" || current === "Error") {
      current = "0";
      left = 0;
      op = "";
      replace = true;
      if (token === "C") continue;
    }
    if (token === "MC") memory = 0;
    else if (token === "M+") {
      memory += Number(current);
      replace = true;
    } else if (token === "MR") {
      current = format(memory);
      replace = false;
    } else if (/^[0-9.]$/.test(token)) {
      if (replace) current = "0";
      replace = false;
      if (token === ".") {
        if (!current.includes(".")) current += ".";
      } else if (current.length < 14)
        current = current === "0" ? token : current + token;
    } else if (token === "⌫") {
      if (!replace)
        current =
          current.length <= 1 ||
          (current.length === 2 && current.startsWith("-"))
            ? "0"
            : current.slice(0, -1);
    } else if (token === "±") current = format(-Number(current));
    else if (token === "%") {
      current = format(
        (Number(current) * (op === "+" || op === "−" ? left : 1)) / 100,
      );
      replace = false;
    } else if (["+", "−", "×", "÷", "="].includes(token)) {
      const n = Number(current);
      if (op && !replace)
        current = format(
          op === "+"
            ? left + n
            : op === "−"
              ? left - n
              : op === "×"
                ? left * n
                : left / n,
        );
      left = Number(current);
      op = token === "=" ? "" : token;
      replace = true;
    }
  }
  return current;
}
export function readout(value: string) {
  const [integer, fraction] = value.split(".");
  if (value.includes("e")) return value;
  return (
    integer.replace(/\B(?=(\d{3})+(?!\d))/g, ",") +
    (fraction === undefined ? "" : "." + fraction)
  );
}
// Both launchers use edit:<section> for creation and edit:<section>/<key>
// for an existing record. The suffix is the stored ID and the motion target.
export const editorFields: Record<
  string,
  {
    noun: string;
    date?: boolean;
    time?: boolean;
    body?: boolean;
  }
> = {
  alarms: { noun: "alarm", time: true },
  calendar: { noun: "event", date: true, time: true, body: true },
  notes: { noun: "note", body: true },
  shopping: { noun: "item" },
};

export interface LocalRecord {
  id: string;
  title: string;
  text: string;
  when: number;
  enabled: boolean;
}
export function readLibrary(json: string | null): LocalRecord[] {
  try {
    const rows = JSON.parse(json ?? "[]");
    if (!Array.isArray(rows)) return [];
    return rows.filter(
      (r) =>
        r &&
        typeof r.id === "string" &&
        typeof r.title === "string" &&
        typeof r.text === "string" &&
        Number.isFinite(r.when) &&
        typeof r.enabled === "boolean",
    );
  } catch {
    return [];
  }
}
export function saveRecord(rows: LocalRecord[], entry: LocalRecord) {
  // Keep a grocery under the shopper's finger when they check or rename it.
  if (entry.id.startsWith("shopping/") && rows.some((r) => r.id === entry.id))
    return rows.map((r) => (r.id === entry.id ? entry : r));
  return [entry, ...rows.filter((r) => r.id !== entry.id)];
}
export function shoppingList(rows: LocalRecord[]) {
  const items = rows.filter((row) => row.id.startsWith("shopping/"));
  const remaining = items.filter((item) => item.enabled);
  const left = remaining.length;
  const summary = left
    ? left + " left"
    : items.length
      ? "all done"
      : "empty list";
  return {
    items,
    remaining,
    summary,
    status: items.length
      ? summary + " · " + (items.length - left) + " in cart"
      : "Add your first item below",
  };
}

export const contacts = [
  { name: "Maya Chen", number: "555 0141", preview: "Coffee at four?" },
  { name: "Sam Rivera", number: "555 0139", preview: "I found the old Nokia." },
  { name: "Aisha Patel", number: "555 0196", preview: "That sunset!" },
];
export function newRecord(
  section: string,
  title: string,
  text = "",
  when = Date.now(),
): LocalRecord {
  return {
    id:
      section +
      "/" +
      Date.now().toString(36) +
      Math.random().toString(36).slice(2, 7),
    title,
    text,
    when,
    enabled: true,
  };
}

// Same size distribution and reading order as the reference's hand-made Start layout.
const order: AppId[] = [
  "phone",
  "people",
  "messaging",
  "mail",
  "calendar",
  "browser",
  "store",
  "photos",
  "music",
  "games",
  "settings",
  "camera",
  "maps",
  "alarms",
  "calculator",
  "wallet",
  "office",
  "notes",
  "usage",
];
export const classicPins = order.map((id) => {
  const small = ["camera", "maps", "alarms", "calculator"].includes(id);
  return {
    id,
    span: {
      columns: small ? 1 : id === "calendar" || id === "photos" ? 4 : 2,
      rows: small ? 1 : 2,
    },
  };
});
export function tilePreview(
  id: string,
  rows: LocalRecord[],
  count: number,
): { motion: "turn" | "bounce" | "windup"; text: string } | null {
  const entry = rows.find((r) => r.id.startsWith(id + "/") && r.enabled);
  switch (id) {
    case "shopping": {
      const { remaining } = shoppingList(rows);
      return remaining.length > 1
        ? {
            motion: "turn",
            text: remaining
              .slice(1, 4)
              .map((item) => item.title)
              .join(" · "),
          }
        : null;
    }
    case "notes":
      return { motion: "turn", text: entry?.title ?? "write a note" };
    case "usage":
      return { motion: "bounce", text: count + " pinned tiles" };
    case "office":
      return {
        motion: "windup",
        text: rows.filter((r) => r.id.startsWith("notes/")).length + " notes",
      };
    case "wallet":
      return { motion: "turn", text: stamps(rows) + " / 10 stamps" };
    case "alarms":
      return entry ? { motion: "bounce", text: entry.title } : null;
    case "music":
      return entry ? { motion: "turn", text: entry.title } : null;
    default:
      return null;
  }
}
export function stamps(rows: LocalRecord[]) {
  return Number(rows.find((row) => row.id === "wallet/card")?.text) || 0;
}
export const mail = [
  ["Weekend plans", "Meet at the station at ten."],
  ["A new playlist", "Try the original loops in music."],
  ["Postcards", "The new album is in Photos."],
];
export const places = [
  ["station", "North entrance · platform 2"],
  ["café", "Market lane · 300 m"],
  ["park", "Lake path · 650 m"],
];
export function utility(id: string, rows: LocalRecord[], pinned: string[]) {
  const count = stamps(rows);
  const score = (player: string) =>
    Number(rows.find((r) => r.id === "score/" + player)?.text) || 0;

  const records = rows.filter((row) => row.id.startsWith("notes/"));
  switch (id) {
    case "usage":
      return {
        title: "data sense",
        info: [
          pinned.length +
            (pinned.length === 1 ? " pinned tile" : " pinned tiles"),
          rows.length +
            (rows.length === 1 ? " saved record" : " saved records"),
          Math.ceil((JSON.stringify(rows).length * 2) / 1024) +
            " KB estimated local data",
        ],
        actions: [],
      };
    case "store":
      return {
        title: "store",
        info: [
          phoneApps.every((a) => pinned.includes(a.id))
            ? "All apps are pinned to Start"
            : "Pin to Start",
        ],
        actions: phoneApps
          .filter((app) => !pinned.includes(app.id))
          .sort((a, b) => a.label.localeCompare(b.label))
          .map((app) => ({
            label: "Pin " + app.label,
            action: "pin:" + app.id,
          })),
      };
    case "browser":
      return {
        title: "browser",
        info: ["Offline reading list"],
        actions: [
          { label: "Using tiles", action: "guide:0" },
          { label: "Navigating hubs", action: "guide:1" },
        ],
      };
    case "guide":
      return null;
    case "maps":
      return {
        title: "maps",
        info: ["Sample walking route"],
        actions: places.map(([label], i) => ({ label, action: "place:" + i })),
      };
    case "mail":
      return {
        title: "mail",
        info: ["Sample inbox"],
        actions: mail.map(([label], i) => ({ label, action: "letter:" + i })),
      };
    case "office":
      return {
        title: "office",
        info: ["Local documents"],
        actions: [
          { label: "New document", action: "edit:notes" },
          ...records.map((r) => ({ label: r.title, action: "edit:" + r.id })),
        ],
      };
    case "wallet":
      return {
        title: "wallet",
        info: ["Coffee card", count + " / 10 stamps"],
        actions: [
          {
            label: count >= 10 ? "Redeem sample card" : "Add stamp",
            action: "save:wallet/card:" + (count >= 10 ? 0 : count + 1),
          },
        ],
      };
    case "games":
      return {
        title: "games",
        info: ["Scoreboard", score("blue") + " — " + score("red")],
        actions: ["blue", "red"].map((player) => ({
          label: "Point for " + player,
          action: "save:score/" + player + ":" + (score(player) + 1),
        })),
      };
    default: {
      const [type, param] = id.split(":");
      const item =
        type === "letter"
          ? mail[Number(param)]
          : type === "place"
            ? places[Number(param)]
            : type === "guide"
              ? [
                  [
                    "Using tiles",
                    "Hold a tile, pick a size and choose done. Swipe left to pin more apps.",
                  ],
                  [
                    "Navigating hubs",
                    "Swipe across People or Photos to switch sections. Back retraces a visit.",
                  ],
                ][Number(param)]
              : null;
      return item ? { title: item[0], info: [item[1]], actions: [] } : null;
    }
  }
}
export function perform(
  action: string,
  go: (page: string) => void,
  pin: (id: string) => void,
  save: (entry: LocalRecord) => void,
) {
  const [kind, id, text] = action.split(":");
  if (kind === "pin") pin(id);
  else if (kind === "save") save({ ...newRecord(kind, id, text), id });
  else go(action);
}

export const startSwitches = [
  ["wallpaper", "Start background"],
  ["hideLabels", "Hide tile labels"],
  ["pauseLive", "Pause live tiles"],
  ["locked", "Lock Start layout"],
] as const;

// Build the same local calendar in the browser and Hermes. Calendar days can
// span 23 or 25 hours, so never page through them by adding milliseconds.
export function shiftMonth(day: Date, offset: number) {
  const next = new Date(day.getFullYear(), day.getMonth() + offset, 1, 12);
  const last = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
  next.setDate(Math.min(day.getDate(), last));
  return next;
}
export function eventStart(day: Date, now = new Date()) {
  const start = new Date(day);
  start.setHours(
    day.toDateString() === now.toDateString()
      ? Math.min(23, now.getHours() + 1)
      : 9,
    0,
    0,
    0,
  );
  return start.getTime();
}
export const weekdays = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
export function calendarMonth(
  day: Date,
  rows: LocalRecord[],
  today = new Date(),
) {
  const year = day.getFullYear(),
    month = day.getMonth();
  const first = (new Date(year, month, 1).getDay() + 6) % 7;
  const last = new Date(year, month + 1, 0).getDate();
  const byDate = new Map<string, LocalRecord[]>();
  for (const event of rows) {
    if (!event.id.startsWith("calendar/")) continue;
    const key = new Date(event.when).toDateString();
    const entries = byDate.get(key) ?? [];
    entries.push(event);
    byDate.set(key, entries);
  }
  const cells = Array.from(
    { length: Math.ceil((first + last) / 7) * 7 },
    (_, i) => {
      const date = new Date(year, month, 1 + i - first, 12);
      const key = date.toDateString();
      const count = byDate.get(key)?.length ?? 0;
      const label = date.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      });
      return {
        date,
        key,
        count,
        label:
          label +
          (count ? ", " + count + (count === 1 ? " event" : " events") : ""),
        outside: date.getMonth() !== month,
        today: key === today.toDateString(),
        selected: key === day.toDateString(),
      };
    },
  );
  return {
    cells,
    year,
    month: day.toLocaleDateString("en-US", { month: "long" }).toLowerCase(),
    heading: day
      .toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
      })
      .toLowerCase(),
    events: (byDate.get(day.toDateString()) ?? []).sort(
      (a, b) => a.when - b.when,
    ),
  };
}

export type CalendarView = "day" | "week" | "month";
export const views: CalendarView[] = ["day", "week", "month"];
export function calendarPeriod(
  day: Date,
  rows: LocalRecord[],
  view: CalendarView,
  today = new Date(),
) {
  const month = calendarMonth(day, rows, today);
  const shift = (n: number) =>
    view === "month"
      ? shiftMonth(day, n)
      : new Date(
          day.getFullYear(),
          day.getMonth(),
          day.getDate() + n * (view === "week" ? 7 : 1),
          12,
        );
  const index = month.cells.findIndex((cell) => cell.selected);
  const monday = index - (index % 7);
  const week = month.cells.slice(monday, monday + 7);
  const start = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - ((today.getDay() + 6) % 7),
    12,
  );
  function label(date: Date) {
    if (view === "month")
      return date.toLocaleDateString("en-US", { month: "long" }).toLowerCase();
    if (view === "day")
      return date
        .toLocaleDateString("en-US", { weekday: "long" })
        .toLowerCase();
    const first = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate() - ((date.getDay() + 6) % 7),
      12,
    );
    const offset = Math.round((+first - +start) / 604800000);
    return (
      ["last week", "this week", "next week"][offset + 1] ??
      first
        .toLocaleDateString("en-GB", { day: "numeric", month: "short" })
        .toLowerCase()
    );
  }
  return {
    ...month,
    week,
    shift,
    // Selecting another cell in the same period must not replay the grid.
    period:
      views.indexOf(view) +
      +(view === "month"
        ? new Date(day.getFullYear(), day.getMonth(), 1)
        : view === "week"
          ? week[0].date
          : day),
    title: label(day),
    next: label(shift(1)),
    context:
      view === "month"
        ? String(month.year)
        : (view === "day" ? day.getDate() + " " : "") +
          month.month +
          " " +
          month.year,
    hours: Array.from({ length: 24 }, (_, hour) => ({
      hour,
      label: (hour % 12 || 12) + (hour < 12 ? " AM" : " PM"),
      events: month.events.filter(
        (event) => new Date(event.when).getHours() === hour,
      ),
    })),
  };
}

export function conversations(rows: LocalRecord[]) {
  return contacts
    .map((person, index) => ({
      person,
      index,
      last: rows.find(
        (row) => row.id.startsWith("chat/") && row.title === person.name,
      ),
    }))
    .sort((a, b) => (b.last?.when ?? 0) - (a.last?.when ?? 0));
}
export function clockTime(when: number) {
  return new Date(when).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function utilityPage(
  id: string,
  rows: LocalRecord[],
  pinned: string[],
  locked = false,
) {
  const page = utility(id, rows, pinned);
  if (!page) return null;
  if (id === "store" && locked) {
    page.actions = [];
    page.info = [
      "Start is locked. Turn off Lock Start layout in Settings to pin apps.",
    ];
  }
  const [kind, param] = id.split(":");
  const index = Number(param);
  const context: Record<string, string> = {
    letter: "mail",
    place: "maps",
    guide: "browser",
  };
  const headings: Record<string, string> = {
    mail: "inbox",
    maps: "walking route",
    office: "recent",
    browser: "reading list",
    wallet: "coffee card",
    store: "apps",
    usage: "local storage",
    games: "scoreboard",
  };
  const hero = kind === "wallet" || kind === "games";
  const commands = hero
    ? page.actions
    : kind === "office"
      ? page.actions.slice(0, 1)
      : [];
  const list = page.actions
    .filter((a) => !commands.includes(a))
    .map((a) => {
      const [type, key] = a.action.split(":");
      const note = rows.find((r) => r.id === key);
      return {
        ...a,
        icon:
          type === "pin"
            ? phoneApps.find((app) => app.id === key)?.icon
            : type === "edit"
              ? ("file-text" as const)
              : undefined,
        title: type === "pin" ? a.label.slice(4) : a.label,
        caption: type === "letter" ? contacts[Number(key)]?.name : undefined,
        preview:
          type === "letter"
            ? mail[Number(key)][1]
            : type === "place"
              ? places[Number(key)][1]
              : note?.text,
      };
    });
  return {
    ...page,
    kind,
    index,
    commands,
    list,
    context: context[kind] ?? page.title,
    heading: headings[kind] ?? page.title,
    sender: kind === "letter" ? contacts[index].name : null,
    description:
      kind === "store"
        ? page.info[0]
        : kind === "office" && !list.length
          ? "No documents yet"
          : kind === "browser"
            ? "Saved offline"
            : null,
  };
}
export type UtilityPage = NonNullable<ReturnType<typeof utilityPage>>;
export const routePoints = [
  [42, 138],
  [144, 87],
  [277, 31],
];
export const streets =
  "M0 27H100L154 0M0 87H320M0 137H189L281 171M42 0V174M97 0V174M144 0V174M211 0V174M277 0V174M320 31H144M211 110L320 146";
export const walk = "M42 138V87H144V31H277";

export const directory = contacts
  .map((person, index) => ({ person, index }))
  .sort((a, b) => a.person.name.localeCompare(b.person.name));
export function alarmOrder(a: LocalRecord, b: LocalRecord) {
  const minutes = (time: number) => {
    const date = new Date(time);
    return date.getHours() * 60 + date.getMinutes();
  };
  return minutes(a.when) - minutes(b.when);
}
