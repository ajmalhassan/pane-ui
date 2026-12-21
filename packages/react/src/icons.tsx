import type { ComponentPropsWithoutRef } from "react";
import { glyphPaths } from "./glyphPaths.js";
import type { GlyphName } from "./iconNames.js";
export { glyphPaths };
export * from "./iconNames.js";
export function Glyph({
  name,
  label,
  size = 24,
  ...props
}: Omit<ComponentPropsWithoutRef<"svg">, "name"> & {
  name: GlyphName;
  label?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 256 256"
      focusable="false"
      fill="currentColor"
      role={label ? "img" : undefined}
      aria-hidden={!label}
      aria-label={label}
      {...props}
    >
      <path d={glyphPaths[name]} />
    </svg>
  );
}
