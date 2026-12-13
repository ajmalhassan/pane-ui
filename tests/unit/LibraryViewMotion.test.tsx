import { act, render, screen } from "@testing-library/react";
import { createRef, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Reflow, ViewTransition, Transition } from "@pane-ui/react";

type Track = {
  target: Element;
  frames: Keyframe[];
  finish: () => void;
  cancel: ReturnType<typeof vi.fn>;
};
let tracks: Track[];
beforeEach(() => {
  tracks = [];
  Object.defineProperty(Element.prototype, "animate", {
    configurable: true,
    value(this: Element, frames: Keyframe[]) {
      let finish!: () => void;
      const finished = new Promise<void>((resolve) => {
        finish = resolve;
      });
      const cancel = vi.fn();
      tracks.push({ target: this, frames, finish, cancel });
      return {
        cancel,
        finished,
        effect: { getComputedTiming: () => ({ progress: 0.5 }) },
      };
    },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  delete (Element.prototype as Partial<Element>).animate;
});

it("hydrates one readable view, keeping its local state and DOM through an interrupted return", async () => {
  const ref = createRef<HTMLDivElement>();
  const view = (key: string, label: string) => (
    <StrictMode>
      <ViewTransition
        ref={ref}
        viewKey={key}
        direction={key === "a" ? "backward" : "forward"}
      >
        <input aria-label={label} />
      </ViewTransition>
    </StrictMode>
  );
  const container = document.body.appendChild(document.createElement("div"));
  container.innerHTML = renderToString(view("a", "original"));
  const field = container.querySelector("input")!;
  field.value = "draft";
  const { rerender } = render(view("a", "original"), {
    container,
    hydrate: true,
  });
  expect(ref.current).toBe(container.firstChild);
  rerender(view("a", "updated"));
  expect(tracks).toHaveLength(0);
  rerender(view("b", "reader"));
  expect(tracks).toHaveLength(2);
  expect(field.parentElement).toHaveAttribute("inert");
  expect(field.parentElement).toHaveAttribute("aria-hidden", "true");
  expect(screen.getByRole("textbox")).toHaveAccessibleName("reader");
  rerender(view("b", "edited"));
  expect(tracks).toHaveLength(2);
  rerender(view("a", "updated"));
  expect(screen.getByRole("textbox")).toBe(field);
  expect(field.value).toBe("draft");
  expect(tracks[0].cancel).toHaveBeenCalled();
  await act(async () => tracks.slice(0, 2).forEach((t) => t.finish()));
  expect(ref.current).toHaveAttribute("data-sliding");
  await act(async () => tracks.slice(2).forEach((t) => t.finish()));
  expect(ref.current).not.toHaveAttribute("data-sliding");
  expect(container.querySelectorAll("input")).toHaveLength(1);
});

it.each(["zero", "unavailable", "reduced"])(
  "settles without travel when motion is %s",
  (mode) => {
    if (mode === "unavailable")
      delete (Element.prototype as Partial<Element>).animate;
    if (mode === "reduced")
      vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const duration = mode === "zero" ? 0 : undefined;
    const settled = vi.fn();
    const view = (key: string) => (
      <ViewTransition duration={duration} viewKey={key} onSettled={settled}>
        <Reflow duration={duration}>
          <span data-reflow={key}>{key}</span>
        </Reflow>
      </ViewTransition>
    );
    const { rerender, container } = render(view("one"));
    rerender(view("two"));
    expect(container).toHaveTextContent(/^two$/);
    expect(settled.mock.calls).toEqual([["two"]]);
    expect(tracks).toHaveLength(0);
  },
);

it("moves only changed items, isolates nested groups and releases active effects", () => {
  const ref = createRef<HTMLDivElement>();
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    function (this: Element) {
      const position = Number(this.getAttribute("data-position") || 0);
      return { x: position, y: 0, width: 100, height: 60 } as DOMRect;
    },
  );
  const view = (x: number, duration?: number) => (
    <Reflow ref={ref} duration={duration}>
      <span data-reflow="first" data-position={x}>
        one
      </span>
      <span data-reflow="second">two</span>
      <Reflow>
        <span data-reflow="first" data-position={x * 2}>
          child
        </span>
      </Reflow>
    </Reflow>
  );
  const { rerender, container, unmount } = render(view(0));
  expect(ref.current).toBe(container.firstChild);
  expect(tracks).toHaveLength(0);
  rerender(view(40));
  expect(tracks).toHaveLength(2);
  const first = tracks.find((t) => t.target.textContent === "one")!;
  expect(first.frames[0].transform).toContain("translate(-40px,0px)");
  rerender(view(40));
  expect(tracks).toHaveLength(2);
  expect(first.cancel).not.toHaveBeenCalled();
  rerender(view(40, 0));
  expect(first.cancel).toHaveBeenCalledOnce();
  unmount();
  tracks.forEach((t) => expect(t.cancel).toHaveBeenCalledOnce());
});

it("animates a newly mounted overlay only on request and retraces the same endpoint", async () => {
  const entered = vi.fn();
  const view = (show: boolean) => (
    <Transition
      show={show}
      appear
      preset="continuum"
      direction={show ? "forward" : "backward"}
      onEntered={entered}
    >
      Panel
    </Transition>
  );
  const { rerender } = render(view(true));
  expect(tracks).toHaveLength(1);
  await act(async () => tracks[0].finish());
  expect(entered).toHaveBeenCalledOnce();
  rerender(view(false));
  expect(tracks[1].frames[1].transform).toBe(tracks[0].frames[0].transform);
});

it("reports only committed destinations after removing the outgoing view", async () => {
  const ref = createRef<HTMLDivElement>();
  const settled = vi.fn((key: string) => {
    expect(ref.current).not.toHaveAttribute("data-sliding");
    expect(ref.current?.childElementCount).toBe(1);
    expect(ref.current?.firstElementChild).toHaveAttribute("data-view", key);
  });
  const view = (key: string, duration = 420) => (
    <StrictMode>
      <ViewTransition
        ref={ref}
        viewKey={key}
        duration={duration}
        onSettled={(id) => settled(id)}
      >
        <span>{key}</span>
      </ViewTransition>
    </StrictMode>
  );
  const { rerender } = render(view("programme"));
  rerender(view("film"));
  rerender(view("programme"));
  await act(async () => tracks.slice(0, 2).forEach((t) => t.finish()));
  expect(settled).not.toHaveBeenCalled();
  await act(async () => tracks.slice(2).forEach((t) => t.finish()));
  rerender(view("programme"));
  rerender(view("saved", 0));
  expect(settled.mock.calls).toEqual([["programme"], ["saved"]]);
});

it("a third selection discards the interrupted destination and settles only the latest key", async () => {
  const settled = vi.fn();
  const ui = (key: string) => (
    <ViewTransition viewKey={key} onSettled={settled}>
      <span>{key}</span>
    </ViewTransition>
  );
  const { rerender } = render(ui("first"));
  const first = screen.getByText("first");
  rerender(ui("second"));
  rerender(ui("third"));
  expect(first.parentElement).toHaveAttribute("inert");
  expect(screen.queryByText("second")).toBeNull();
  await act(async () => tracks.slice(0, 2).forEach((track) => track.finish()));
  expect(settled).not.toHaveBeenCalled();
  await act(async () => tracks.slice(2).forEach((track) => track.finish()));
  expect(settled.mock.calls).toEqual([["third"]]);
  expect(first).not.toBeInTheDocument();
});
