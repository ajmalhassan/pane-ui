import { useEffect, useRef, useState, type MouseEvent } from "react";

// Leave modified clicks, downloads and other browsing contexts to the browser.
export function followsHere(event: MouseEvent<HTMLAnchorElement>) {
  const link = event.currentTarget;
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey &&
    !link.hasAttribute("download") &&
    (!link.target || link.target === "_self")
  );
}

/** Keep real anchors and wait for the SDK's last departing tile before following one. */
export function useTileLinks() {
  const pending = useRef<HTMLAnchorElement | null>(null);
  const [selectedId, select] = useState<string>();
  useEffect(() => {
    function restore() {
      pending.current = null;
      select(undefined);
    }
    window.addEventListener("pageshow", restore);
    window.addEventListener("popstate", restore);
    return () => {
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("popstate", restore);
    };
  }, []);
  function follow(event: MouseEvent<HTMLAnchorElement>, id: string) {
    if (!followsHere(event)) return;
    event.preventDefault();
    if (pending.current) return;
    pending.current = event.currentTarget;
    select(id);
  }
  const exit =
    selectedId === undefined
      ? undefined
      : {
          selectedId,
          show: false,
          retainSpace: true,
          onExited() {
            const link = pending.current;
            if (!link) return;
            const here = location.href.split("#")[0];
            location.assign(link.href);
            // Hash links leave this document mounted. Re-enable the board in place.
            if (link.href.split("#")[0] === here) {
              select(undefined);
              pending.current = null;
            }
          },
        };
  return { follow, exit };
}
