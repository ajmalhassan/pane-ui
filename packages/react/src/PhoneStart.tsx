"use client";
import { NavigationContext } from "./phoneNavigation.js";
import { useMemo, useContext } from "react";
import { TileSequence, type TileSequenceProps } from "./TileSequence.js";
import { startWave } from "./startWaveWeb.js";

export interface PhoneStartProps extends Omit<TileSequenceProps, "mode"> {
  speed?: number;
  version?: "8.0" | "8.1";
}

/** The playback rate belongs to this board, including the stagger before each turn. */
export function PhoneStart({
  speed: rate,
  version: profile,
  duration,
  ...props
}: PhoneStartProps) {
  const nav = useContext(NavigationContext);
  const speed = rate ?? nav?.speed ?? 1;
  const version = profile ?? nav?.version;
  const enabled = speed > 0 && Number.isFinite(speed);
  const mode = useMemo<typeof startWave>(() => {
    if ((speed === 1 || !enabled) && version !== "8.0") return startWave;
    return (root, tiles, id, entering, frame, ms) => {
      const play = startWave(root, tiles, id, entering, frame, ms, version);
      if (!play) return;
      return (...params) => {
        const animation = play(...params);
        if (animation) animation.playbackRate = speed;
        return animation;
      };
    };
  }, [speed, enabled, version]);
  return (
    <TileSequence {...props} mode={mode} duration={enabled ? duration : 0} />
  );
}
