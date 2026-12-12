"use client";
import { useEffect, useState, type RefObject } from "react";
import { useEnvironment } from "./useEnvironment.js";

/** Gate polling on visible and decorative animation on motionAllowed.
 * User pause and request cancellation stay under the application's control. */
export function useTileActivity(ref: RefObject<Element | null>) {
  const { hidden, reduced } = useEnvironment();
  const [inside, setInside] = useState(true);
  useEffect(() => {
    if (!ref.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      const last = entries[entries.length - 1];
      if (last) setInside(last.isIntersecting);
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref]);
  const visible = inside && !hidden;
  return { visible, motionAllowed: visible && !reduced, reduced };
}
