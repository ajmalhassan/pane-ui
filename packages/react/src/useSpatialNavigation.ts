"use client";
import { useEffect, useLayoutEffect, type RefObject } from "react";

export interface SpatialNavigationOptions {
  enabled?: boolean;
  /** Continue from the opposite edge if an arrow reaches the boundary. */
  wrap?: boolean;
  /** Each matching element should be a single focusable action. */
  selector?: string;
}

const arrows = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];

// Use screen coordinates so physical arrows follow RTL, spanning cells and
// container reflow. Prefer candidates in the same lane over diagonal jumps.
function next(
  nodes: HTMLElement[],
  from: HTMLElement,
  key: number,
  wrap: boolean,
) {
  const rect = from.getBoundingClientRect();
  const [lo, hi, start, end] =
    key < 2
      ? (["left", "right", "top", "bottom"] as const)
      : (["top", "bottom", "left", "right"] as const);
  const sign = key % 2 ? 1 : -1;
  let winner: HTMLElement | undefined;
  let best: number[] = [];
  for (const node of nodes) {
    if (node === from) continue;
    const box = node.getBoundingClientRect();
    const distance = sign === 1 ? box[lo] - rect[hi] : rect[lo] - box[hi];
    const across = Math.max(rect[start] - box[end], box[start] - rect[end], 0);
    const behind = distance < -0.5;
    if (
      behind &&
      (!wrap || across || (box[lo] + box[hi] - rect[lo] - rect[hi]) * sign >= 0)
    )
      continue;
    const rank = [
      Number(behind),
      Number(across > 0),
      Math.hypot(Math.max(0, distance), across),
      distance,
      Math.abs(box[start] + box[end] - rect[start] - rect[end]),
    ];
    const different = rank.findIndex((value, i) => value !== best[i]);
    if (!winner || (different >= 0 && rank[different] < best[different])) {
      winner = node;
      best = rank;
    }
  }
  return winner;
}

const useLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Roving tab stop for a group of actions. Leave forms and ordinary links in native tab order. */
export function useSpatialNavigation(
  ref: RefObject<HTMLElement | null>,
  {
    enabled = true,
    wrap = false,
    selector = "button, a[href]",
  }: SpatialNavigationOptions = {},
) {
  useLayout(() => {
    const root = ref.current;
    if (!enabled || !root) return;
    const original = new Map<HTMLElement, string | null>();
    let current: HTMLElement | undefined;
    const restore = (node: HTMLElement, value: string | null) => {
      if (value === null) node.removeAttribute("tabindex");
      else node.setAttribute("tabindex", value);
      original.delete(node);
    };
    const sync = () => {
      const all = Array.from(root.querySelectorAll<HTMLElement>(selector));
      const nodes = all.filter(
        (node) =>
          !node.matches(":disabled,[aria-disabled=true]") &&
          !node.closest("[hidden],[inert]") &&
          (typeof node.checkVisibility !== "function" ||
            node.checkVisibility({ visibilityProperty: true })),
      );
      const available = new Set(nodes);
      for (const [node, value] of original)
        if (!root.contains(node) || !node.matches(selector))
          restore(node, value);
      const previous = current;
      const active = root.ownerDocument.activeElement as HTMLElement | null;
      current =
        active && available.has(active)
          ? active
          : previous && available.has(previous)
            ? previous
            : nodes[0];
      for (const node of all) {
        if (!original.has(node))
          original.set(node, node.getAttribute("tabindex"));
        const index = node === current ? 0 : -1;
        if (node.getAttribute("tabindex") !== String(index))
          node.tabIndex = index;
      }
      if (
        previous &&
        previous !== current &&
        (active === previous ||
          (hadFocus && active === root.ownerDocument.body))
      )
        current?.focus();
      return nodes;
    };
    let hadFocus = false;
    const focus = () => {
      hadFocus = true;
      sync();
    };
    const blur = (event: FocusEvent) => {
      if (
        event.relatedTarget ||
        (current?.isConnected && !current.matches(":disabled,[hidden]"))
      )
        hadFocus = false;
    };
    const move = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        event.shiftKey
      )
        return;
      const key = arrows.indexOf(event.key);
      if (key === -1) return;
      const nodes = sync();
      if (!current || current !== event.target) return;
      event.preventDefault();
      next(nodes, current, key, wrap)?.focus();
    };
    root.addEventListener("focusin", focus);
    root.addEventListener("focusout", blur);
    root.addEventListener("keydown", move);
    const resize =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(sync);
    resize?.observe(root);
    const observer = new MutationObserver(sync);
    observer.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["disabled", "aria-disabled", "hidden", "inert", "href"],
    });
    sync();
    return () => {
      resize?.disconnect();
      observer.disconnect();
      root.removeEventListener("focusin", focus);
      root.removeEventListener("focusout", blur);
      root.removeEventListener("keydown", move);
      original.forEach((value, node) => restore(node, value));
    };
  }, [ref, enabled, wrap, selector]);
}
