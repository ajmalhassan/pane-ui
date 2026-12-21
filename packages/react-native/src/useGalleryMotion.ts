import { enter, exit } from "./galleryTracks.generated.js";
import { useMemo, useState } from "react";
import { type Animated, Easing } from "react-native";
import { usePresence } from "./Motion.js";
import { motionCurve, type Track } from "./motionCurve.js";

export interface GalleryMotionOptions {
  open: boolean;
  /** Height of the clipped photo viewport in layout units. */
  height: number;
  onExited?: () => void;
}

export function useGalleryMotion({
  open,
  height,
  onExited,
}: GalleryMotionOptions) {
  const [returning, setReturning] = useState(open);
  const track = returning ? exit : enter;
  // Change tracks at endpoints only. Interruptions retrace the live clock.
  const { present, progress } = usePresence(
    {
      show: open,
      duration: track.duration,
      onEntered: () => setReturning(true),
      onExited: () => {
        setReturning(false);
        onExited?.();
      },
    },
    Easing.linear,
  );
  return useMemo(() => {
    const curve = motionCurve(progress, track.duration, returning);
    const shift = (points: Track) => ({
      transform: [{ translateY: curve(points, height / 350) }],
    });
    return {
      present,
      mask: shift(track.mask),
      photo: { ...shift(track.drop), opacity: curve(track.photo) },
      barHeight: (height * 31) / 350,
      gridBar: shift(track.gridBar),
      photoBar: shift(track.photoBar),
      actions: shift(track.actions),
    };
  }, [present, progress, height, returning, track]);
}
