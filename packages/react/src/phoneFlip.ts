// One deterministic whole-tile turn. Both renderers use
// normalized progress so reversing the artwork doesn't change the clock.
export const phoneTurnMs = 750;
export function phoneTurn(progress: number) {
  // Reach the edge after one third of the time, then ease into the new face.
  return progress <= 1 / 3
    ? (10 ** (3 * progress) - 1) / 18
    : 1 - (150 ** (1.5 * (1 - progress)) - 1) / 298;
}
