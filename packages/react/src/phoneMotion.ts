// Logical distances use a 480-wide screen. The planner is shared with native.
// See study 11 for provenance and the distinction between Start and app rows.
export type PhoneLeg =
  | "forwardIn"
  | "forwardOut"
  | "backwardIn"
  | "backwardOut";
export type PhonePreset =
  | "auto"
  | "smooth"
  | "page"
  | "turnstile"
  | "picker"
  | "apps"
  | "hub"
  | "panorama"
  | "pivot"
  | "pivot-list"
  | "surface"
  | "drop"
  | "panel"
  | "sheet"
  | "swivel"
  | "scrim";
export type PhoneRole =
  | "heading"
  | "row"
  | "content"
  | "bar"
  | "background"
  | "title"
  | "label";
export type PhoneVersion = "8.1" | "8.0";
export interface PhoneRect {
  x: number;
  y: number;
  width: number;
  height: number;
}
export interface PhoneTarget extends PhoneRect {
  id: string;
  role?: PhoneRole;
}
export interface PhonePose {
  x: number;
  y: number;
  scale: number;
  scaleX: number;
  scaleY: number;
  angle: number;
  tilt: number;
  opacity: number;
}
export interface PhoneSequence {
  duration: number;
  offsets: number[];
  sample: (progress: number) => Partial<PhonePose>;
  anchor?: boolean;
}
/** An optional transition on a single navigation edge, including its return. */
export type PhoneTransition = ((
  leg: PhoneLeg,
  part: PhoneTarget,
  selected: boolean,
  width: number,
) => PhoneSequence) & { wholePage?: boolean };
export interface PhoneOptions {
  transition?: PhoneTransition;
  leg: PhoneLeg;
  preset?: PhonePreset;
  version?: PhoneVersion;
  selectedId?: string;
  continuum?: boolean;
}
export interface PhoneTrack extends PhoneTarget {
  sequence?: PhoneSequence;
  kind:
    | "sequence"
    | "bar"
    | "turn"
    | "swing"
    | "slide"
    | "drop"
    | "panel"
    | "sheet"
    | "swivel"
    | "scrim"
    | "label";
  leg: PhoneLeg;
  delay: number;
  duration: number;
  angle: number;
  pivot: number;
  depth: number;
  originX: number;
  originY: number;
  camera: number;
  unit: number;
  exponent: number;
}
export const phoneIntro = { background: 1040, title: 1640, content: 1240 };
const labelTimes = {
  forwardIn: 350,
  forwardOut: 120,
  backwardIn: 200,
  backwardOut: 300,
};

const rowTiming = {
  "8.1": { forwardIn: 180, forwardOut: 102, backwardIn: 144, backwardOut: 102 },
  "8.0": { forwardIn: 350, forwardOut: 134, backwardIn: 168, backwardOut: 134 },
};

export function planPhoneMotion(
  screen: Pick<PhoneRect, "width" | "height">,
  parts: readonly PhoneTarget[],
  {
    leg,
    preset = "auto",
    transition,
    selectedId,
    version = "8.1",
    continuum = false,
  }: PhoneOptions,
) {
  const { width, height } = screen;
  const unit = width / 480;
  const incoming = leg.endsWith("In"),
    right = leg === "forwardIn" || leg === "backwardOut";
  const classic = version === "8.0",
    apps = preset === "apps";
  const root: PhoneTarget = { id: "", width, height, x: 0, y: 0 };
  const visible = parts.filter(
    (p) =>
      p.width > 0 &&
      p.height > 0 &&
      p.x < width &&
      p.y < height &&
      p.x + p.width > 0 &&
      p.y + p.height > 0,
  );
  const tracks: PhoneTrack[] = [];
  function add(
    p: PhoneTarget,
    kind: PhoneTrack["kind"],
    duration: number,
    delay = 0,
  ) {
    const track: PhoneTrack = {
      exponent:
        kind === "swing" || kind === "drop" || (apps && classic && incoming)
          ? 2
          : kind === "sheet" || kind === "swivel"
            ? 6
            : 5,
      ...p,
      leg,
      kind,
      duration,
      delay,
      unit,
      angle: right ? 80 : -50,
      camera: unit * 1000,
      pivot: width * (classic || right ? 0.6 : 0.4),
      depth: classic ? 0 : 100 * unit,
      originX: width / 2 - p.x,
      originY: height / 2 - p.y,
    };
    tracks.push(track);
    return track;
  }
  if (!(width > 0 && height > 0)) return { tracks, duration: 0 };
  if (transition) {
    for (const part of !transition.wholePage && visible.length
      ? visible
      : [root]) {
      const sequence = transition(leg, part, part.id === selectedId, width);
      add(part, "sequence", sequence.duration).sequence = sequence;
    }
  } else if (preset === "smooth" && leg === "backwardOut") {
    for (const part of visible.length ? visible : [root]) {
      const duration = 130;
      const distance = Math.min(width, part.width) * 0.05;
      const heading =
        part === root || part.role === "heading" || part.role === "title";
      add(part, "sequence", duration).sequence = {
        duration,
        offsets: [0, 1],
        sample: (t) => ({
          y: distance * t,
          opacity: 1 - (heading ? 0.78 : 1) * t,
        }),
      };
    }
  } else if (
    leg === "forwardIn" &&
    (preset === "smooth" ||
      preset === "panorama" ||
      preset === "surface" ||
      preset === "pivot" ||
      preset === "pivot-list")
  ) {
    // A cold launch can spend seconds on a splash. Model only the reveal
    // after handoff. Once inside, push and Back retain normal page motion.
    const smooth = preset === "smooth";
    const surface = preset === "surface";
    const wide = preset === "panorama";
    for (const part of surface || !visible.length ? [root] : visible) {
      if (part.role === "bar") {
        add(part, "bar", 220);
        continue;
      }
      const title = part.role === "title";
      const header =
        title || part.role === "heading" || (smooth && part === root);
      const span = smooth ? Math.min(width, part.width) : width;
      const duration = surface ? 150 : wide ? 660 : 180;
      const track = add(
        part,
        "sequence",
        duration,
        wide || surface || header
          ? 0
          : smooth || preset === "pivot-list"
            ? Math.min(240, 64 + (0.27 * Math.max(0, part.y)) / (span / 480))
            : 24,
      );
      track.sequence = {
        duration,
        offsets: Array.from({ length: 33 }, (_, i) => i / 32),
        sample(t) {
          const left = 1 - t;
          if (surface)
            return { scale: 1 - 0.16 * left ** 3, opacity: Math.min(1, t * 3) };
          // The collection travels as a plane. Only the oversize hub title
          // lingers over it, regardless of how many rows are visible.
          const distance = wide ? (title ? 1.28 : 0.73) : header ? 0.18 : 0.12;
          return {
            x: span * distance * left ** (wide && title ? 2.6 : 3.6),
            opacity:
              smooth && header
                ? 0.28 + 0.72 * Math.min(1, t * 3.5)
                : Math.min(1, t * (wide ? 7 : 3.5)),
          };
        },
      };
    }
  } else if (preset === "picker") {
    // The destination crosses the still-visible pivot from the top.
    const duration = incoming ? 180 : 150;
    add(root, "sequence", duration).sequence = {
      duration,
      offsets: Array.from({ length: 13 }, (_, i) => i / 12),
      sample(t) {
        const away = (incoming ? 1 - t : t) ** 3;
        return {
          opacity: 1 - away,
          y: -height * 0.14 * away,
          scaleY: 1 - 0.22 * away,
        };
      },
    };
  } else if (preset === "turnstile") add(root, "turn", incoming ? 190 : 85);
  else if (preset === "panel") add(root, "panel", 240);
  else if (preset === "sheet" && right)
    add(root, "sheet", incoming ? 400 : 270);
  else if (preset === "swivel") add(root, "swivel", incoming ? 350 : 250);
  else if (preset === "scrim") add(root, "scrim", incoming ? 200 : 250);
  else if (preset === "hub" && leg === "forwardIn") {
    const swing = add(root, "swing", 460, 35);
    swing.angle = 90;
    swing.camera = 1670 * unit;
    swing.pivot = width / 2 + 230 * unit;
    swing.depth = 0;
    for (const part of visible.length ? visible : [root])
      add(part, "slide", 950, 35);
  } else if (preset === "drop" && leg === "backwardOut") {
    for (const part of visible.length ? visible : [root]) {
      if (continuum && part.role === "title")
        add(part, "label", labelTimes[leg]);
      else add(part, "drop", 150);
    }
  } else if (preset === "page" || !visible.length) {
    add(root, "turn", classic ? (incoming ? 350 : 167) : incoming ? 300 : 128);
  } else {
    let last = 0;
    let selected: PhoneTrack | undefined;
    for (const part of visible) {
      // The command strip moves from the bottom independently of the list.
      // Including it in the stagger delays the selected row by a screen height.
      if (!apps && part.role === "bar") {
        add(part, "bar", incoming ? 240 : 84, incoming ? 76 : 0);
        continue;
      }
      const y = Math.max(0, part.y);
      const delay = apps
        ? 145 * (1 - y / height)
        : classic
          ? Math.min(220, (0.36 * y) / unit)
          : Math.min(300, (0.375 * y) / unit);
      const ms = apps
        ? classic
          ? incoming
            ? 250
            : 167
          : incoming
            ? 300
            : 128
        : rowTiming[version][leg];
      const active = part.id === selectedId;
      const label = continuum && (right ? part.role === "title" : active);
      const t = add(
        part,
        label ? "label" : "turn",
        label ? labelTimes[leg] : ms,
        delay,
      );
      if (apps) {
        t.pivot = width * (classic ? 0.5 : incoming ? 0.4 : 0.6);
        t.depth = classic ? 0 : unit * (incoming ? 100 : 50);
        t.angle = classic && incoming ? -80 : -50;
      }
      if (active && !incoming) selected = t;
      else if (label && right) t.delay = 0;
      else last = Math.max(last, delay);
    }
    if (selected) selected.delay = last + (apps ? 150 : 140);
  }
  return {
    tracks,
    duration: tracks.reduce((end, t) => Math.max(end, t.duration + t.delay), 0),
  };
}

export function phoneEase(
  t: number,
  exponent: number,
  entering: boolean,
): number {
  return entering
    ? 1 - phoneEase(1 - t, exponent, false)
    : Math.expm1(exponent * t) / Math.expm1(exponent);
}
export function phoneSample(track: PhoneTrack, progress: number) {
  const { leg, kind, unit, duration } = track;
  const t = Math.min(1, Math.max(0, progress));
  const incoming = leg.endsWith("In");
  const eased = phoneEase(t, track.exponent, incoming || kind === "sheet");
  const travel = incoming ? 1 - eased : eased;
  const p: PhonePose = {
    x: 0,
    y: 0,
    scaleX: 1,
    scaleY: 1,
    scale: 1,
    angle: 0,
    tilt: 0,
    opacity: 1,
  };
  switch (kind) {
    case "sequence":
      return Object.assign(p, track.sequence?.sample(t));
    case "bar":
      p.y =
        track.height *
        (incoming
          ? (1 - t) ** 3 - 0.06 * Math.sin(t * Math.PI)
          : 1 - (1 - t) ** 3);
      break;
    case "turn":
      p.angle = track.angle * Math.min(1, travel / 0.999);
      p.opacity = Math.min(1, (1 - travel) * 1000);
      break;
    case "swing":
      p.angle = 90 * travel;
      break;
    case "slide":
      p.x =
        unit *
        travel *
        phoneIntro[
          track.role === "title" || track.role === "heading"
            ? "title"
            : track.role === "background"
              ? "background"
              : "content"
        ];
      break;
    case "drop":
      p.y = 185 * unit * eased;
      p.opacity = Math.min(1, ((1 - t) * duration) / 40);
      break;
    case "panel":
      p.y = track.height * (incoming ? (1 - t) ** 3 : t ** 3);
      break;
    case "sheet":
      p.y = track.height * travel;
      break;
    case "scrim":
      p.opacity = incoming ? t : 1 - t;
      break;
    case "swivel":
      p.tilt = (incoming ? -45 : 45) * travel;
      p.opacity = Math.min(1, (1 - travel) * 100);
      break;
    case "label": {
      const weighted = (weight: number, v = t, enter = incoming) =>
        phoneEase(Math.min(1, Math.max(0, v)), Math.log(weight), enter);
      const ms = t * duration;
      if (leg === "forwardOut") {
        p.y = 200 * unit * weighted(150);
        p.tilt = -80 * weighted(60);
        p.scale = 1 + 0.5 * weighted(150);
        p.opacity = Math.min(1, (120 - ms) / 20);
      } else if (leg === "forwardIn") {
        const u = (ms - 100) / 250;
        const settle =
          u < 0.5
            ? 0.5 * weighted(7.5, 2 * u, false)
            : 1 - 0.5 * weighted(7.5, 2 - 2 * u, false);
        p.y =
          unit *
          (ms < 100 ? 200 - 240 * weighted(60, ms / 100) : 40 * (settle - 1));
        p.tilt = 50 * (1 - weighted(10));
        p.scale = 1 + 0.5 * (1 - t) ** 2;
        p.opacity = weighted(10, ms / 167);
      } else if (leg === "backwardOut") {
        p.scale = 1 - 0.15 * weighted(10);
        p.opacity = 1 - weighted(50, t, true);
      } else {
        p.y = -20 * unit * (1 - weighted(10));
        p.tilt = 90 * (1 - weighted(10));
      }
    }
  }
  return p;
}

// A second push in a board stack needs only this whole-page transition.
// Keep the list, document and conversation tracks out of that import path.
export const surfaceTransition: PhoneTransition = Object.assign(
  (leg: PhoneLeg) => {
    const incoming = leg.endsWith("In");
    const forward = leg.startsWith("forward");
    const duration = incoming ? 300 : 150;
    const steps = Math.ceil(duration / 12);
    return {
      duration,
      offsets: Array.from({ length: steps + 1 }, (_, i) => i / steps),
      sample(t: number) {
        const away = incoming ? (1 - t) ** 4 : t ** 3;
        return {
          opacity: 1 - away,
          scale: 1 + (incoming === forward ? -0.06 : 0.04) * away,
        };
      },
    };
  },
  { wholePage: true },
);
