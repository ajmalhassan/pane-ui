import {
  createContext,
  type RefObject,
  type ComponentRef,
  type Context,
} from "react";
import type { ScrollView, View } from "react-native";
import { revealOffset } from "./tileReveal.generated.js";

type Body = RefObject<ComponentRef<typeof ScrollView> | null> | null;
export const PhoneScroll: Context<Body> = createContext<Body>(null);

// Measure once at handoff. No per-frame scroll events or JS animation.
export function revealInPhone(
  body: Body,
  target: ComponentRef<typeof View> | null,
  edge: "first" | "tile" | "end",
  inset = 0,
  height?: number,
) {
  const scroll = body?.current;
  if (!scroll) return;
  const viewport = scroll.getNativeScrollRef?.()?.getBoundingClientRect?.();
  const content = scroll.getInnerViewRef?.()?.getBoundingClientRect?.();
  const rect = target?.getBoundingClientRect?.();
  if (!viewport?.height || !content?.height || !rect) return;
  const current = viewport.y - content.y;
  const top = rect.y - content.y + inset;
  const next = Math.min(
    Math.max(0, content.height - viewport.height),
    revealOffset(current, viewport.height, top, height ?? rect.height, edge),
  );
  if (next !== current) scroll.scrollTo({ y: next, animated: false });
  return rect.y + current - next;
}
