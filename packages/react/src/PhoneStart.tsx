"use client";
import { phoneTileStyle } from "./phoneTileStyle.js";
import { NavigationContext } from "./phoneNavigation.js";
import { useContext } from "react";
import { TileSequence, type TileSequenceProps } from "./TileSequence.js";
import { startWave } from "./startWaveWeb.js";

export interface PhoneStartProps extends Omit<TileSequenceProps, "mode"> {
  version?: "8.0" | "8.1";
}

/** The playback rate belongs to this board, including the stagger before each turn. */
export function PhoneStart({
  speed: rate,
  version: profile,
  ...props
}: PhoneStartProps) {
  const nav = useContext(NavigationContext);
  const speed = rate ?? nav?.speed ?? 1;
  const version = profile ?? nav?.version;
  return (
    <TileSequence
      {...props}
      data-phone-tiles=""
      style={{ ...phoneTileStyle(speed), ...props.style }}
      mode={version === "8.0" ? classicWave : startWave}
      speed={speed}
    />
  );
}

const classicWave: typeof startWave = (root, tiles, id, entering, frame, ms) =>
  startWave(root, tiles, id, entering, frame, ms, "8.0");
