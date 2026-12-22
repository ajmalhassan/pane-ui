import type { CSSProperties } from "react";
import { tileMotion } from "./launcherModel.js";

/** Keep the press and edit response on the same clock as the tile turns. */
export function phoneTileStyle(speed: number) {
  return {
    "--wp-pickup": (speed > 0 ? tileMotion.pickup / speed : 0) + "ms",
    "--wp-idle-scale": tileMotion.idleScale,
    "--wp-dim": tileMotion.neighborOpacity,
  } as CSSProperties;
}
