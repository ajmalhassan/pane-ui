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
