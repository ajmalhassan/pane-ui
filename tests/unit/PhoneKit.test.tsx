import {
  createTileTracker,
  revealOffset,
} from "../../packages/react/src/tileReveal";
import { useState } from "react";
import { fitTileLayout, PhoneChange } from "../../packages/react/src/phone";
import { StackContent } from "../../packages/react/src/phoneNavigation";
import {
  act,
  renderHook,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { expect, it, vi, beforeEach, afterEach } from "vitest";
import {
  changeDatePart,
  formatTimeOfDay,
  accentNames,
  phoneAccents,
  accentInk,
  phoneAccentText,
  pageTransitions,
  PhoneFrame,
  PhoneStart,
  ListPicker,
  phoneGlyphs,
  loopIndex,
  PageStack,
  LoopingSelector,
  DatePicker,
  Gallery,
  ListDetail,
} from "../../packages/react/src/phone";

import { usePageStack } from "../../packages/react/src/phoneNavigation";

beforeEach(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.setAttribute("open", "");
    },
  });
  Object.defineProperty(HTMLDialogElement.prototype, "close", {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.removeAttribute("open");
    },
  });
});
afterEach(() => {
  cleanup();
  delete (HTMLDialogElement.prototype as Partial<HTMLDialogElement>).showModal;
  delete (HTMLDialogElement.prototype as Partial<HTMLDialogElement>).close;
  vi.restoreAllMocks();
});
it("keeps the day valid at short months and handles noon and midnight", () => {
  const leap = new Date(2024, 1, 29, 12, 5);
  expect(changeDatePart(leap, false, 2, "2025").getDate()).toBe(28);
  expect(changeDatePart(new Date(2025, 0, 31), false, 0, "2").getDate()).toBe(
    28,
  );
  expect(changeDatePart(leap, true, 2, "AM").getHours()).toBe(0);
  expect(formatTimeOfDay(leap.getHours(), leap.getMinutes())).toBe("12:05 PM");
  expect(loopIndex(-301, 60)).toBe(59);
  expect(accentNames).toHaveLength(20);
});
it("keeps two visits to the same route distinct and restores the previous draft on Back", async () => {
  render(
    <PageStack
      initialRoute="list"
      speed={0}
      render={(route, nav) => (
        <>
          <input aria-label="draft" />
          <button onClick={() => nav.navigate(route)}>visit</button>
          <button onClick={nav.back}>back</button>
        </>
      )}
    />,
  );
  const input = screen.getByLabelText("draft");
  fireEvent.change(input, { target: { value: "first" } });
  const visit = screen.getByText("visit");
  visit.focus();
  fireEvent.click(visit);
  expect(screen.getByRole("textbox")).toHaveValue("");
  fireEvent.click(screen.getByRole("button", { name: "back" }));
  expect(screen.getByRole("textbox")).toHaveValue("first");
  expect(visit).toHaveFocus();
});
it("wraps an accessible selector in both directions without changing focus", () => {
  const change = vi.fn();
  render(
    <LoopingSelector
      label="day"
      options={["a", "b", "c"].map((value) => ({ label: value, value }))}
      value="a"
      onValueChange={change}
    />,
  );
  const wheel = screen.getByRole("spinbutton");
  wheel.focus();
  fireEvent.keyDown(wheel, { key: "ArrowUp" });
  expect(change).toHaveBeenCalledWith("c");
  fireEvent.keyDown(wheel, { key: "ArrowDown" });
  expect(change).toHaveBeenLastCalledWith("b");
  expect(wheel).toHaveFocus();
});
it("commits a date only after accepting the picker", async () => {
  const change = vi.fn();
  render(
    <DatePicker
      label="date"
      value={new Date(2024, 0, 31)}
      onValueChange={change}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: /date/i }));
  fireEvent.keyDown(await screen.findByRole("spinbutton", { name: "Month" }), {
    key: "ArrowDown",
  });
  expect(change).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "done" }));
  await waitFor(() =>
    expect(change).toHaveBeenCalledWith(new Date(2024, 1, 29)),
  );
});

it("returns from a photo through the grid and album before exiting the gallery", () => {
  const exit = vi.fn();
  render(
    <Gallery
      albums={[
        {
          id: "summer",
          label: "Summer",
          items: [{ id: "lake", label: "Lake" }],
        },
      ]}
      renderImage={(item, fit) => <span>{item.label + " " + fit}</span>}
      onExit={exit}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Open Summer" }));
  fireEvent.click(screen.getByRole("button", { name: "View Lake" }));
  fireEvent.keyDown(screen.getByText("Lake contain"), { key: "Escape" });
  fireEvent.keyDown(screen.getByRole("button", { name: "View Lake" }), {
    key: "Escape",
  });
  expect(exit).not.toHaveBeenCalled();
  fireEvent.keyDown(screen.getByRole("button", { name: "Open Summer" }), {
    key: "Escape",
  });
  expect(exit).toHaveBeenCalledTimes(1);
});
it("handles a removed record without losing the way back to its list", () => {
  const list = (items: { id: string }[]) => (
    <ListDetail
      items={items}
      header="Contacts"
      renderRow={({ id }) => ({ label: id, accessibilityLabel: id })}
      renderDetail={({ id }) => ({ title: id, body: "details" })}
    />
  );
  const { rerender } = render(list([{ id: "Ada" }]));
  fireEvent.click(screen.getByRole("button", { name: "Ada" }));
  expect(screen.getByText("details")).toBeVisible();
  rerender(list([]));
  fireEvent.click(screen.getByRole("button", { name: "back to list" }));
  expect(screen.getByText("Contacts")).toBeVisible();
});
it("gives every accent readable text on the tile and on both phone surfaces", () => {
  const contrast = (a: string, b: string) => {
    const luminance = (hex: string) =>
      [1, 3, 5].reduce((total, offset, i) => {
        const c = parseInt(hex.slice(offset, offset + 2), 16) / 255;
        return (
          total +
          [0.2126, 0.7152, 0.0722][i] *
            (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
        );
      }, 0.05);
    const x = luminance(a),
      y = luminance(b);
    return Math.max(x / y, y / x);
  };
  for (const name of accentNames) {
    const tile = phoneAccents[name];
    expect(
      contrast(tile, accentInk(tile) === "#000" ? "#000000" : "#ffffff"),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrast(phoneAccentText(name, "dark"), "#101114"),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrast(phoneAccentText(name, "light"), "#fafafa"),
    ).toBeGreaterThanOrEqual(4.5);
  }
  expect(Object.keys(phoneGlyphs)).toHaveLength(16);
});
it("dismisses an inline picker before sending Back to its host", () => {
  const exit = vi.fn();
  render(
    <PhoneFrame
      initialRoute="a"
      speed={0}
      onExit={exit}
      render={() => (
        <ListPicker
          label="Color"
          options={[
            { value: "red", label: "Red" },
            { value: "blue", label: "Blue" },
          ]}
          value="red"
          onValueChange={() => {}}
        />
      )}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: /Color/ }));
  expect(screen.getByText("Blue")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Back" }));
  expect(screen.queryByText("Blue")).toBeNull();
  expect(exit).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Back" }));
  expect(exit).toHaveBeenCalledTimes(1);
});

it("remembers the resolved transition on Back and respects a link override", () => {
  const resolve = vi.fn(() => pageTransitions.reader);
  const { result } = renderHook(() =>
    usePageStack({
      initialRoute: "inbox",
      render: () => null,
      transitionFor: resolve,
    }),
  );
  const active = () => result.current.pages.at(-1)!;
  act(() => active().navigation.navigate("letter", { selectedId: "sender" }));
  expect(resolve).toHaveBeenCalledWith("inbox", "letter");
  expect(active().page).toMatchObject({
    selectedId: "sender",
    transition: pageTransitions.reader,
  });
  act(() => active().page.onExited());
  expect(active().page.transition).toBe(pageTransitions.reader);
  act(() => active().page.onEntered());
  act(() => {
    result.current.back();
  });
  expect(active().page.transition).toBe(pageTransitions.reader);
  act(() => active().page.onExited());
  expect(active().page).toMatchObject({
    direction: "backward",
    selectedId: "sender",
    transition: pageTransitions.reader,
  });
  act(() => active().page.onEntered());
  act(() =>
    active().navigation.navigate("letter", {
      transition: pageTransitions.document,
    }),
  );
  expect(active().page.transition).toBe(pageTransitions.document);
  expect(resolve).toHaveBeenCalledTimes(1);
  act(() => {
    result.current.back();
  });
  expect(active().page.transition).toBe(pageTransitions.document);
});

it.each(["back", "home"] as const)(
  "lets a new tile interrupt the return after %s without accepting a stale completion",
  (action) => {
    const { result } = renderHook(() =>
      usePageStack({
        initialRoute: "board",
        renderStart: () => null,
        render: () => null,
      }),
    );
    const top = () => result.current.pages.at(-1)!;
    act(() => top().navigation.navigate("first"));
    act(() => top().page.onExited());
    act(() => top().page.onEntered());
    act(() => {
      top().navigation[action]();
    });
    act(() => top().page.onExited());
    const finishReturn = top().page.onEntered;
    expect(top().page.appear).toBe(true);
    expect(top().navigation.active).toBe(true);
    act(() => top().navigation.navigate("second", { selectedId: "B" }));
    expect(top().page).toMatchObject({
      show: false,
      direction: "forward",
      selectedId: "B",
    });
    act(() => top().navigation.navigate("third"));
    act(() => top().page.onExited());
    act(() => finishReturn());
    expect(top().navigation.route).toBe("second");
    expect(top().navigation.active).toBe(false);
    act(() => top().page.onEntered());
    expect(top().navigation.active).toBe(true);
    expect(result.current.pages).toHaveLength(2);
  },
);

it("restores focus to the latest tile even if the previous return never settled", () => {
  let finishReturn!: () => void;
  render(
    <PageStack
      initialRoute="board"
      speed={0}
      renderStart={(nav, presence) => (
        <PhoneStart
          {...presence}
          onEntered={() => {
            finishReturn = presence.onEntered;
          }}
          items={["A", "B"].map((id) => ({
            id,
            content: <button onClick={() => nav.navigate(id)}>{id}</button>,
          }))}
        />
      )}
      render={(id, nav) => <button onClick={nav.back}>close {id}</button>}
    />,
  );
  const click = (name: string) =>
    fireEvent.click(screen.getByRole("button", { name }));
  click("A");
  click("close A");
  click("B");
  click("close B");
  act(() => finishReturn());
  expect(screen.getByText("B")).toHaveFocus();
});

it("fits the original spans to measured width and text size without saving the adaptation", () => {
  const layout = [{ id: "A", span: { columns: 2, rows: 2 } }];
  const fit = (width: number, fontScale = 1) =>
    fitTileLayout(layout, {
      columns: 4,
      gap: 8,
      width,
      fontScale,
      minWidth: 140,
      minHeight: 140,
    });
  expect(fit(360)).toEqual(layout);
  expect(fit(272)[0].span).toEqual({ columns: 4, rows: 3 });
  expect(fit(360, 2)[0].span).toEqual({ columns: 4, rows: 4 });
  expect(fit(360)).toEqual([{ id: "A", span: { columns: 2, rows: 2 } }]);
  expect(fit(0)).toEqual(layout);
  expect(
    fitTileLayout([{ id: "wide", span: { columns: 4, rows: 2 } }], {
      columns: 2,
      width: 320,
    })[0].span.columns,
  ).toBe(2);
});

it("keeps a disappearing action's focus in its page and announces in-place changes once", () => {
  function Detail() {
    const [done, setDone] = useState(false);
    return (
      <>
        <h2>reservation</h2>
        <PhoneChange
          value={Number(done)}
          announcement={done ? "Bike held" : undefined}
        >
          {done ? "reserved" : "available"}
        </PhoneChange>
        {!done && <button onClick={() => setDone(true)}>reserve</button>}
      </>
    );
  }
  render(<PageStack initialRoute="station" render={() => <Detail />} />);
  const live = screen.getByRole("status");
  expect(live.textContent).toBe("");
  const reserve = screen.getByRole("button");
  reserve.focus();
  fireEvent.click(reserve);
  expect(document.activeElement).toBe(screen.getByRole("heading"));
  expect(screen.getByRole("status")).toBe(live);
  expect(live.textContent).toBe("Bike held");
});
it("retains the last committed detail during Home when the route data is removed", () => {
  let data: string | undefined = "active";
  const { result, rerender } = renderHook(() =>
    usePageStack({
      initialRoute: "board",
      render: (route) => (route === "ride" ? data : "board"),
    }),
  );
  const top = () => result.current.pages.at(-1)!;
  act(() => top().navigation.navigate("ride"));
  act(() => top().page.onExited());
  act(() => top().page.onEntered());
  const view = render(
    <StackContent
      render={() => data}
      navigation={top().navigation}
      exiting={false}
    />,
  );
  act(() => {
    top().navigation.home();
    data = undefined;
  });
  rerender();
  view.rerender(
    <StackContent
      render={() => data}
      navigation={top().navigation}
      exiting={top().exiting}
    />,
  );
  expect(view.container.textContent).toBe("active");
});

it("does not render removed records in intermediate details on the way Home", () => {
  function Wallet() {
    const [ticket, remove] = useState<string | undefined>("T101");
    return (
      <PageStack
        speed={0}
        initialRoute="home"
        render={(route, nav) => {
          if (route === "home")
            return ticket ? (
              <button onClick={() => nav.navigate("ticket")}>open</button>
            ) : (
              <h1>empty</h1>
            );
          if (!ticket) throw new Error("stale lookup");
          return route === "ticket" ? (
            <button onClick={() => nav.navigate("question")}>cancel</button>
          ) : (
            <button
              onClick={() => {
                if (nav.home()) remove(undefined);
              }}
            >
              confirm
            </button>
          );
        }}
      />
    );
  }
  render(<Wallet />);
  for (const name of ["open", "cancel", "confirm"])
    fireEvent.click(screen.getByRole("button", { name }));
  expect(screen.getByRole("heading").textContent).toBe("empty");
});

it("leaves a surviving input alone and honors a deliberate focus target with motion off", () => {
  const target = { current: null as HTMLHeadingElement | null };
  function Detail({ value }: { value: number }) {
    return (
      <>
        <h2 tabIndex={-1} ref={target}>
          Choose again
        </h2>
        <input aria-label="filter" />
        <PhoneChange
          value={value}
          focusRef={value === 2 ? target : undefined}
          announcement={"step " + value}
        >
          step
        </PhoneChange>
      </>
    );
  }
  const page = (value: number) => (
    <PageStack
      initialRoute="list"
      speed={0}
      render={() => <Detail value={value} />}
    />
  );
  const { rerender } = render(page(0));
  const field = screen.getByRole("textbox");
  field.focus();
  rerender(page(1));
  expect(document.activeElement).toBe(field);
  rerender(page(2));
  expect(document.activeElement).toBe(target.current);
});

it("refits the same web tile when the parent or root text changes", () => {
  let measure!: () => void;
  const observed: HTMLElement[] = [];
  const disconnect = vi.fn();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: () => void) {
        measure = callback;
      }
      observe(el: HTMLElement) {
        observed.push(el);
      }
      disconnect = disconnect;
    },
  );
  try {
    const { unmount } = render(
      <PhoneStart
        show
        responsive
        items={[{ id: "train", content: <button>Rye</button> }]}
      />,
    );
    const [board, text] = observed;
    const target = screen.getByRole("button");
    target.focus();
    function resize(width: number, rem: number) {
      Object.defineProperty(board, "clientWidth", {
        configurable: true,
        value: width,
      });
      Object.defineProperty(text, "offsetWidth", {
        configurable: true,
        value: rem,
      });
      act(() => measure());
      expect(document.activeElement).toBe(target);
      return target.parentElement?.style.gridArea;
    }
    expect(resize(360, 16)).toBe("span 2 / span 2");
    expect(resize(272, 16)).toBe("span 3 / span 4");
    expect(resize(360, 32)).toBe("span 4 / span 4");
    expect(resize(360, 16)).toBe("span 2 / span 2");
    unmount();
    expect(disconnect).toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
  }
});

it("reveals the first inserted tile on return and leaves ordinary Back and reorder alone", () => {
  const board = (show: boolean, ids: string[]) => (
    <div className="wp-phone-scroll">
      <PhoneStart
        revealNew
        retainSpace
        speed={0}
        show={show}
        items={ids.map((id) => ({ id, content: <button>{id}</button> }))}
      />
    </div>
  );
  const { container, rerender } = render(board(true, ["a", "b"]));
  const pane = container.firstElementChild as HTMLElement;
  Object.defineProperty(pane, "clientHeight", { value: 200 });
  pane.scrollTop = 75;
  rerender(board(false, ["a", "b"]));
  pane.scrollTop = 0; // WebKit can lose the offset under a hidden parent.
  rerender(board(true, ["b", "a"]));
  expect(pane.scrollTop).toBe(75);
  const next = ["b", "a", "new"];
  rerender(board(false, next));
  const ticket = screen.getByText("new");
  vi.spyOn(ticket.parentElement!, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 260, 100, 90),
  );
  rerender(board(true, next));
  expect(pane.scrollTop).toBe(225);
  expect(document.activeElement).toBe(ticket);
  pane.scrollTop = 60;
  rerender(board(true, [...next, "another"]));
  expect(pane.scrollTop).toBe(60);
});

it("keeps the end of a tall recovery panel visible only on a new result", () => {
  const result = (value: number) => (
    <div className="wp-phone-scroll">
      <PhoneChange reveal value={value}>
        Retry
      </PhoneChange>
    </div>
  );
  const { container, rerender } = render(result(1));
  const pane = container.firstElementChild as HTMLElement;
  Object.defineProperty(pane, "clientHeight", { value: 200 });
  vi.spyOn(screen.getByText("Retry"), "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 40, 100, 300),
  );
  rerender(result(2));
  expect(pane.scrollTop).toBe(140);
  rerender(result(2));
  expect(pane.scrollTop).toBe(140);
});

it("tracks a hidden addition once, ignoring initial, removed and renamed tiles", () => {
  const track = createTileTracker();
  const one = { id: "one", label: "Rye" };
  const two = { id: "two", label: "Dover" };
  expect(track(false, [])).toBeUndefined();
  expect(track(true, [one, two])).toBeUndefined();
  track(false, [one, two]);
  expect(track(true, [{ ...one, label: "London" }])).toBeUndefined();
  track(false, [one]);
  track(false, [one, two]);
  expect(track(true, [one, two, { id: "three" }])).toBe(two);
  expect(track(true, [one, two])).toBeUndefined();
  expect(revealOffset(20, 200, 80, 100, "tile")).toBe(20);
  expect(revealOffset(200, 200, 80, 100, "first")).toBe(0);
  expect(revealOffset(0, 200, 100, 300, "tile")).toBe(100);
  expect(revealOffset(0, 200, 100, 300, "end")).toBe(200);
});
