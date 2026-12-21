import { startGlyphs as strokes } from "./launcherModel.js";
export function StartGlyph({
  name,
  size = 24,
}: {
  name: keyof typeof strokes;
  size?: number;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    >
      <path d={strokes[name]} />
    </svg>
  );
}
