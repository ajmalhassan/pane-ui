import type { ComponentPropsWithoutRef } from "react";
import { phoneGlyphs, type IconName } from "./phoneKit.js";
export function PhoneIcon({
  name,
  ...props
}: ComponentPropsWithoutRef<"svg"> & { name: IconName }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="miter"
      aria-hidden="true"
      {...props}
    >
      <path d={phoneGlyphs[name]} />
    </svg>
  );
}
