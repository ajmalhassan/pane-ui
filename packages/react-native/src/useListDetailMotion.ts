import { useMemo, useState } from "react";
import { motionCurve, type Track } from "./motionCurve.js";
import { type Animated, Easing, I18nManager } from "react-native";
import { usePresence } from "./Motion.js";
import { listDetailTracks } from "./listDetailTracks.generated.js";

export interface ListDetailMotionOptions {
  open: boolean;
  /** Width of the animated viewport in layout units. */
  width: number;
  /** Height of both command areas, in layout units. */
  barHeight?: number;
  layout?: "page" | "panorama";
}

// Swap the direction-specific tracks only at settled endpoints. A quick
// reversal retraces the running track, preserving the current frame.
export function useListDetailMotion({
  open,
  width,
  barHeight = (width * 31) / 210,
  layout = "page",
}: ListDetailMotionOptions) {
  const [returning, setReturning] = useState(open);
  const tracks = listDetailTracks[returning ? "back" : layout];
  const { progress, present } = usePresence(
    {
      show: open,
      duration: tracks.duration,
      onEntered: () => setReturning(true),
      onExited: () => setReturning(false),
    },
    Easing.linear,
  );

  const styles = useMemo(() => {
    const unit = width / 210;
    const horizontal = unit * (I18nManager.isRTL ? -1 : 1);
    const curve = motionCurve(progress, tracks.duration, returning);
    const y = (track: Track) => ({ translateY: curve(track, unit) });
    const x = (track: Track) => ({ translateX: curve(track, horizontal) });
    const bar = (track: Track) => ({
      transform: [{ translateY: curve(track, barHeight / 31) }],
    });
    return {
      list: { opacity: curve(tracks.list) },
      preview: { opacity: curve(tracks.preview) },
      selected: {
        opacity: curve(tracks.label),
        transformOrigin: I18nManager.isRTL ? "right center" : "left center",
        transform: [
          x(tracks.labelX),
          y(tracks.labelY),
          { scaleX: curve(tracks.scaleX) },
          { scaleY: curve(tracks.scaleY) },
        ],
      },
      listBar: bar(tracks.listBar),
      listActions: bar(tracks.listActions),
      detail: {
        opacity: curve(tracks.body),
        transform: [y(tracks.bodyY), { scale: curve(tracks.bodyScale) }],
      },
      detailTitle: {
        opacity: curve(tracks.title),
        transform: [y(tracks.titleY), x(tracks.titleX)],
      },
      detailBar: bar(tracks.detailBar),
      detailActions: bar(tracks.detailActions),
    };
  }, [tracks, width, barHeight, progress, returning]);
  return { ...styles, present, barHeight };
}
