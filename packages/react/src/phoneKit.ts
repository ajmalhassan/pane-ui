// Accent names and sRGB values in the Windows Phone registry order.
export const phoneAccents = {
  lime: "#a4c400",
  green: "#60a917",
  emerald: "#008a00",
  teal: "#00aba9",
  cyan: "#1ba1e2",
  cobalt: "#0050ef",
  indigo: "#6a00ff",
  violet: "#aa00ff",
  pink: "#f472d0",
  magenta: "#d80073",
  crimson: "#a20025",
  red: "#e51400",
  orange: "#fa6800",
  amber: "#f0a30a",
  yellow: "#e3c800",
  brown: "#825a2c",
  olive: "#6d8764",
  steel: "#647687",
  mauve: "#76608a",
  taupe: "#87794e",
} as const;
export type PhoneAccent = keyof typeof phoneAccents;
export const accentNames = Object.keys(phoneAccents) as PhoneAccent[];
function luminance(color: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(color.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function accentInk(color: string) {
  return luminance(color) > 0.179 ? "#000" : "#fff";
}
// Keep the original fill for tiles. Adjust accent text against the phone
// background until it meets the text contrast threshold.
export function phoneAccentText(accent: PhoneAccent, mode: "light" | "dark") {
  const dark = mode === "dark";
  const rgb = phoneAccents[accent];
  for (let i = 0; i <= 20; i++) {
    const color =
      "#" +
      [1, 3, 5]
        .map((n) => {
          const c = parseInt(rgb.slice(n, n + 2), 16);
          return Math.round(c + (((dark ? 255 : 0) - c) * i) / 20)
            .toString(16)
            .padStart(2, "0");
        })
        .join("");
    const light = luminance(color);
    if (dark ? light >= 0.21 : light <= 0.17) return color;
  }
  return dark ? "#ffffff" : "#000000";
}
export function formatTimeOfDay(hour: number, minute: number) {
  return (
    (hour % 12 || 12) +
    ":" +
    String(minute).padStart(2, "0") +
    (hour < 12 ? " AM" : " PM")
  );
}
export function formatShortDate(date: Date) {
  return [date.getMonth() + 1, date.getDate(), date.getFullYear()].join("/");
}
export function loopIndex(index: number, count: number) {
  return count > 0 ? ((index % count) + count) % count : 0;
}
export interface PickerOption {
  value: string;
  label: string;
}
export interface PickerProps {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  options: readonly PickerOption[];
}
export interface PhoneDateProps {
  label: string;
  value: Date;
  onValueChange: (value: Date) => void;
  minYear?: number;
  maxYear?: number;
}
export interface AccentPickerProps {
  value: PhoneAccent;
  onValueChange: (value: PhoneAccent) => void;
  label?: string;
}
export function dateFields(
  date: Date,
  time: boolean,
  minYear = date.getFullYear() - 100,
  maxYear = date.getFullYear() + 100,
) {
  const year = date.getFullYear(),
    month = date.getMonth(),
    hour = date.getHours();
  const sequence = (
    start: number,
    end: number,
    format = (v: number) => String(v),
  ) =>
    Array.from({ length: end - start + 1 }, (_, i) => ({
      value: String(i + start),
      label: format(i + start),
    }));
  const fields: Omit<PickerProps, "onValueChange">[] = time
    ? [
        {
          label: "Hour",
          value: String(hour % 12 || 12),
          options: sequence(1, 12),
        },
        {
          label: "Minute",
          value: String(date.getMinutes()),
          options: sequence(0, 59, (n) => String(n).padStart(2, "0")),
        },
        {
          label: "Period",
          value: hour < 12 ? "AM" : "PM",
          options: ["AM", "PM"].map((label) => ({ label, value: label })),
        },
      ]
    : [
        { label: "Month", value: String(month + 1), options: sequence(1, 12) },
        {
          label: "Day",
          value: String(date.getDate()),
          options: sequence(1, new Date(year, month + 1, 0).getDate()),
        },
        {
          label: "Year",
          value: String(year),
          options: sequence(minYear, maxYear),
        },
      ];
  return fields;
}
export function changeDatePart(
  date: Date,
  time: boolean,
  index: number,
  value: string,
) {
  const result = new Date(date);
  const n = Number(value);
  if (time) {
    if (index === 0)
      result.setHours((n % 12) + (date.getHours() >= 12 ? 12 : 0));
    else if (index === 1) result.setMinutes(n);
    else result.setHours((date.getHours() % 12) + (value === "PM" ? 12 : 0));
  } else if (index === 1) result.setDate(n);
  else {
    result.setDate(1);
    if (index === 0) result.setMonth(n - 1);
    else result.setFullYear(n);
    const days = new Date(
      result.getFullYear(),
      result.getMonth() + 1,
      0,
    ).getDate();
    result.setDate(Math.min(date.getDate(), days));
  }
  return result;
}

// 24-unit stroke paths, usable with any SVG renderer.
export type IconName =
  | "messages"
  | "people"
  | "photos"
  | "settings"
  | "phone"
  | "mail"
  | "back"
  | "start"
  | "search"
  | "arrow"
  | "add"
  | "send"
  | "sun"
  | "music"
  | "signal"
  | "wifi";
export const phoneGlyphs: Record<IconName, string> = {
  signal: "M3 18v4h2v-4z M9 13v9h2v-9z M15 8v14h2V8z M21 2v20h2V2z",
  wifi: "M2 8a15 15 0 0 1 20 0 M5 12a10 10 0 0 1 14 0 M8 16a6 6 0 0 1 8 0 M11 20h2",
  messages: "M3 4h18v13H11l-5 4v-4H3z M7 9h10 M7 12h7",
  people:
    "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M2 21v-3a7 7 0 0 1 14 0v3 M17 4a4 4 0 0 1 0 8 M19 15a6 6 0 0 1 3 6",
  photos: "M3 3h18v18H3z M4 18l6-7 4 4 3-3 4 5 M15 7h.01",
  settings:
    "M10 2h4l1 4 4-1 2 4-3 3 3 3-2 4-4-1-1 4h-4l-1-4-4 1-2-4 3-3-3-3 2-4 4 1z M16 12a4 4 0 1 0-8 0 4 4 0 0 0 8 0",
  phone: "M5 2l5 5-3 3c2 4 3 5 7 7l3-3 5 5c-7 9-24-8-17-17z",
  mail: "M2 5h20v15H2z M2 5l10 8L22 5",
  back: "M10 5l-7 7 7 7 M3 12h12a6 6 0 0 1 6 6",
  start:
    "M3 5l8-1v7H3z M13 3.75L23 2v9H13z M3 13h8v7l-8-1z M13 13h10v9l-10-1.75z",
  search: "M16 10a6 6 0 1 0-12 0 6 6 0 0 0 12 0 M15 15l7 7",
  arrow: "M3 12h18 M14 5l7 7-7 7",
  add: "M12 3v18 M3 12h18",
  send: "M2 3l20 9-20 9 4-9z M6 12h16",
  sun: "M16 12a4 4 0 1 0-8 0 4 4 0 0 0 8 0 M12 1v3 M12 20v3 M1 12h3 M20 12h3 M4 4l2 2 M18 18l2 2 M20 4l-2 2 M6 18l-2 2",
  music:
    "M9 18V5l12-3v13 M9 5v4l12-3 M9 18c0 4-7 4-7 0s7-4 7 0 M21 15c0 4-7 4-7 0s7-4 7 0",
};

export interface PhoneChangeOptions {
  /** The content identity. Updating it runs a reveal without remounting children. */
  value: string | number;
  /** Reveal changed content inside a PhoneScreen, prioritizing the trailing action. */
  reveal?: boolean;
  /** Announce a result only when the active view's identity changes. */
  announcement?: string;
  effect?: "period" | "menu" | "update" | "fade";
  appear?: boolean;
}
export function phoneChangeMotion(
  effect: PhoneChangeOptions["effect"],
  back: boolean,
) {
  switch (effect) {
    case "period":
      return { x: back ? -72 : 72, y: 0, opacity: 0, duration: 320 };
    case "menu":
      return { x: 0, y: 44, opacity: 0, duration: 210 };
    case "fade":
      return { x: 0, y: 0, opacity: 0.25, duration: 175 };
    default:
      return { x: 0, y: 9, opacity: 0.15, duration: 165 };
  }
}

// Fractions of time and distance for a tap, measured separately from a drag.
export const phonePivotTracks = {
  duration: 480,
  label: [
    [0, 0.04, 0.11, 0.18, 0.32, 0.46, 0.66, 0.87, 1],
    [1, 0.84, 0.53, 0.37, 0.19, 0.094, 0.03, 0, 0],
  ],
  body: [
    [0, 0.31, 0.38, 0.45, 0.52, 0.66, 0.8, 1],
    [1, 0.34, 0.235, 0.17, 0.12, 0.06, 0.022, 0],
  ],
  exitOpacity: [
    [0, 0.18, 1],
    [1, 0, 0],
  ],
  exitPosition: [
    [0, 0.24, 1],
    [0, -0.38, -1],
  ],
  opacity: [
    [0, 0.24, 0.31, 0.5, 1],
    [0, 0, 0.42, 1, 1],
  ],
};
