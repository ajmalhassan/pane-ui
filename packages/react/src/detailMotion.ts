import { listDetailTracks } from "./listDetailTracks.js";
import type { PhonePose, PhoneTransition } from "./phoneMotion.js";

type Curve = Record<number, number>;

// Keep the measured time keys. Sampling at regular intervals can erase the
// 12 ms reveal of the conversation or the last few pixels of a settling bar.
function detail(layout: "page" | "panorama"): PhoneTransition {
  return (leg, part, selected, width) => {
    const forward = leg.startsWith("forward");
    const source = listDetailTracks[forward ? layout : "back"];
    const list = leg === "forwardOut" || leg === "backwardIn";
    const entering = leg.endsWith("In");
    const split = forward ? 150 : 241;
    const start = entering ? split : 0;
    const duration = entering ? source.duration - split : split;
    const unit = width / 210;
    const times = new Set([0, 1]);
    function curve(data: Curve, factor = 1) {
      const keys = Object.keys(data).map(Number);
      for (const k of keys)
        if (k > start && k < start + duration)
          times.add((k - start) / duration);
      return (ms: number) => {
        const i = keys.findIndex((k) => k >= ms);
        if (i < 0) return data[keys[keys.length - 1]] * factor;
        if (!i) return data[keys[0]] * factor;
        const a = keys[i - 1],
          b = keys[i];
        return (data[a] + (data[b] - data[a]) * ((ms - a) / (b - a))) * factor;
      };
    }
    let pose: (ms: number) => Partial<PhonePose>;
    const anchor = list && selected;
    if (part.role === "bar") {
      const y = curve(
        list ? source.listBar : source.detailBar,
        part.height / 31,
      );
      const actions = curve(
        list ? source.listActions : source.detailActions,
        part.height / 31,
      );
      // A single strip carries its icons. Keep the base reveal and the small
      // action overshoot without adding both full offscreen distances.
      pose = (ms) => ({ y: y(ms) + Math.min(0, actions(ms)) });
    } else if (anchor) {
      const opacity = curve(source.label);
      const x = curve(source.labelX, unit),
        y = curve(source.labelY, unit);
      const scaleX = curve(source.scaleX),
        scaleY = curve(source.scaleY);
      pose = (ms) => ({
        opacity: opacity(ms),
        x: x(ms),
        y: y(ms),
        scaleX: scaleX(ms),
        scaleY: scaleY(ms),
      });
    } else if (list) {
      const opacity = curve(source.list);
      pose = (ms) => ({ opacity: opacity(ms) });
    } else if (part.role === "title") {
      const opacity = curve(source.title);
      const x = curve(source.titleX, unit),
        y = curve(source.titleY, unit);
      pose = (ms) => ({ opacity: opacity(ms), x: x(ms), y: y(ms) });
    } else {
      const opacity = curve(source.body);
      const y = curve(source.bodyY, unit),
        scale = curve(source.bodyScale);
      pose = (ms) => ({ opacity: opacity(ms), y: y(ms), scale: scale(ms) });
    }
    return {
      duration,
      anchor,
      offsets: [...times].sort((a, b) => a - b),
      sample: (t) => pose(start + t * duration),
    };
  };
}

/** A thread name folds down. The body appears before the destination title. */
export const threadTransition = detail("page");
/** A hub selection travels diagonally while the profile rises into place. */
export const profileTransition = detail("panorama");

// These clocks start at the first visible change. Incoming legs start when the
// outgoing page has finished. Distances are fractions of the viewport width.
function detailPage(
  kind: "reader" | "document" | "editor" | "surface",
): PhoneTransition {
  return (leg, part, selected, width) => {
    const incoming = leg.endsWith("In");
    const forward = leg.startsWith("forward");
    const reader = kind === "reader";
    const document = kind === "document";
    const duration = reader
      ? incoming
        ? forward
          ? 500
          : 390
        : 120
      : document
        ? incoming
          ? forward
            ? 390
            : 210
          : 130
        : incoming
          ? 300
          : 150;
    const bar = part.role === "bar";
    const heading = part.role === "title" || part.role === "heading";
    return {
      duration,
      anchor: reader && selected && leg === "forwardOut",
      offsets: Array.from(
        { length: Math.ceil(duration / 12) + 1 },
        (_, i) => i / Math.ceil(duration / 12),
      ),
      sample(t) {
        const ms = t * duration;
        const progress = (start: number, end: number) =>
          Math.min(1, Math.max(0, (ms - start) / (end - start)));
        if (bar) {
          const away = incoming
            ? (1 - progress(duration * 0.6, duration)) ** 3
            : t ** 3;
          return { y: away * part.height * (document ? 0.15 : 1) };
        }
        if (reader) {
          if (leg === "forwardOut") {
            if (!selected) return { opacity: 1 - progress(0, 60) };
            const drift = progress(0, 110);
            return {
              opacity: 1 - progress(45, 120),
              x: width * 0.34 * drift,
              y: width * 0.54 * drift,
            };
          }
          if (leg === "backwardOut")
            return { opacity: 1 - progress(0, 110), y: width * 0.23 * t };
          if (leg === "backwardIn") return { opacity: progress(175, 260) };
          const away = (1 - progress(230, 415)) ** 2;
          return heading
            ? {
                opacity: progress(215, 295),
                x: width * 0.34 * away,
                y: -width * 0.05 * away,
              }
            : { opacity: progress(265, 420), y: width * 0.11 * away };
        }
        if (document) {
          if (!incoming)
            return { opacity: 1 - t, y: width * (forward ? -0.07 : 0.05) * t };
          return { opacity: progress(40, 150) };
        }
        const away = incoming ? (1 - t) ** 4 : t ** 3;
        if (kind === "surface")
          return {
            opacity: 1 - away,
            scale: 1 + (incoming === forward ? -0.06 : 0.04) * away,
          };
        return {
          opacity: 1 - away,
          y: width * (incoming === forward ? 0.53 : -0.09) * away,
        };
      },
    };
  };
}

/** Edge defaults for a stack. Explicit transitions on PageLink take priority. */
export const pageTransitions = {
  standard: undefined,
  thread: threadTransition,
  profile: profileTransition,
  reader: detailPage("reader"),
  document: detailPage("document"),
  editor: detailPage("editor"),
  surface: Object.assign(detailPage("surface"), { wholePage: true }),
};
