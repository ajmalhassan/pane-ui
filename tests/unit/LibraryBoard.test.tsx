import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { expect, it } from "vitest";
import {
  TileBoard,
  BoardLink,
  BoardButton,
  TileMosaic,
  FlipArtwork,
  TileMotion,
  useTileNavigation,
  Transition,
} from "../../packages/react/src";

it("lays out independent groups in a shared wave without changing DOM order", () => {
  const { container } = render(
    <TileBoard
      groups={[
        {
          rows: ["a b", "a c"],
          items: [
            {
              id: "a",
              content: (
                <BoardLink
                  label="Open photos"
                  href="/photos"
                  artwork={
                    <TileMosaic columns={1}>
                      <FlipArtwork front="sun" back="snow" />
                    </TileMosaic>
                  }
                />
              ),
            },
            {
              id: "c",
              content: (
                <BoardButton label="New" iconOnly>
                  +
                </BoardButton>
              ),
            },
            { id: "b", content: "Second" },
          ],
        },
        { rows: ["d d", "d d"], items: [{ id: "d", content: "Fourth" }] },
      ]}
    />,
  );
  expect(container.querySelectorAll(".wp-tile-sequence")).toHaveLength(1);
  expect(screen.getByRole("link", { name: "Open photos" })).toHaveAttribute(
    "href",
    "/photos",
  );
  expect(screen.getByRole("button", { name: "New" })).toHaveAttribute(
    "type",
    "button",
  );
  expect(container.querySelector("[data-flip-artwork]")).toHaveAttribute(
    "aria-hidden",
    "true",
  );
  expect(
    container.querySelectorAll(".wp-tile-sequence-item")[1],
  ).toContainElement(screen.getByRole("button"));
});
it("rejects invalid area maps before CSS silently discards the layout", () => {
  const renderBoard = (rows: string[]) =>
    renderToString(
      <TileBoard groups={[{ rows, items: [{ id: "a", content: "A" }] }]} />,
    );
  expect(() => renderBoard(["a a", "a ."])).toThrow(/rectangle/);
  expect(() => renderBoard(["a b"])).toThrow(/unknown/i);
  expect(() => renderBoard(["."])).toThrow(/missing/i);
  expect(() => renderBoard(["a a", "a"])).toThrow(/width/i);
});
it.each([
  [[], /at least one row/],
  [["a b", "a"], /equal width/],
  [["a x"], /Unknown tile: x/],
  [["a a"], /Missing tile: b/],
  [["a b", "a a"], /rectangle: a/],
] as const)(
  "validates inactive breakpoint rows %j during SSR",
  (rows, reason) => {
    const items = ["a", "b"].map((id) => ({ id, content: id }));
    const renderMap = () =>
      renderToString(
        <TileBoard
          groups={[{ rows: ["a b"], rowsAt: { narrow: rows }, items }]}
        />,
      );
    expect(renderMap).toThrow(new RegExp("group 1 .*narrow.*" + reason.source));
  },
);

it("supports translated motion controls", () => {
  render(
    <TileMotion labels={{ pause: "Pause", resume: "Resume" }}>Art</TileMotion>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Pause" }));
  expect(screen.getByRole("button", { name: "Resume" })).toBeEnabled();
});
it("retraces a detail and focuses the remounted trigger", async () => {
  function App() {
    const nav = useTileNavigation<"detail">();
    return (
      <>
        <TileBoard
          {...nav.boardProps}
          groups={[
            {
              rows: ["one"],
              items: [
                {
                  id: "one",
                  content: (
                    <BoardButton
                      ref={nav.triggerRef("detail")}
                      label="Open"
                      onClick={() => nav.navigate("detail")}
                    />
                  ),
                },
              ],
            },
          ]}
        />
        <Transition {...nav.transitionProps}>
          <h2 ref={nav.headingRef} tabIndex={-1}>
            {nav.current}
          </h2>
          <button onClick={() => nav.navigate(null)}>Back</button>
        </Transition>
      </>
    );
  }
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Open" }));
  expect(await screen.findByRole("heading", { name: "detail" })).toHaveFocus();
  fireEvent.click(screen.getByRole("button", { name: "Back" }));
  expect(await screen.findByRole("button", { name: "Open" })).toHaveFocus();
});

it("keeps unequal groups under one camera and validates each map independently", () => {
  const { container } = render(
    <TileBoard
      captions="always"
      stackAt="wide"
      groups={["a", "b b", "c . ."].map((row) => ({
        label: row[0],
        rows: [row, row],
        items: [{ id: row[0], content: row[0] }],
      }))}
    />,
  );
  expect(container.querySelectorAll(".wp-board-group")).toHaveLength(3);
  expect(container.querySelectorAll(".wp-tile-sequence")).toHaveLength(1);
  expect(screen.getAllByRole("heading")).toHaveLength(3);
});

it("uses visual position across spans and skips disabled tiles, restoring a lost tab stop", async () => {
  const board = (disabled: boolean) => (
    <TileBoard
      navigation="spatial"
      groups={[
        {
          rows: ["a a b c", "d . b c"],
          items: ["a", "c", "b", "d"].map((id) => ({
            id,
            content: (
              <BoardButton
                disabled={id === "b" || (disabled && id === "c")}
                label={id}
              />
            ),
          })),
        },
      ]}
    />
  );
  const result = render(board(false));
  const [a, c, b, d] = screen.getAllByRole("button");
  for (const [i, node] of [a, c, b, d].entries()) {
    const x = [0, 300, 200, 0][i],
      y = i === 3 ? 100 : 0;
    node.getBoundingClientRect = () =>
      new DOMRect(x, y, i === 0 ? 190 : 90, i === 1 || i === 2 ? 190 : 90);
  }
  a.focus();
  expect(c.tabIndex).toBe(-1);
  fireEvent.keyDown(a, { key: "ArrowDown" });
  expect(d).toHaveFocus();
  fireEvent.keyDown(d, { key: "ArrowRight" });
  expect(c).toHaveFocus();
  result.rerender(board(true));
  await waitFor(() => expect(a).toHaveFocus());
  expect(a.tabIndex).toBe(0);
});

it("keeps disabled actions out of the roving order, wraps visually and restores native tabindex", () => {
  const board = (navigation: "spatial" | "native") => (
    <TileBoard
      wrap
      navigation={navigation}
      groups={[
        {
          rows: ["a b c"],
          items: ["a", "b", "c"].map((id) => ({
            id,
            content: <BoardButton label={id} aria-disabled={id === "b"} />,
          })),
        },
      ]}
    />
  );
  const view = render(board("spatial"));
  const [a, b, c] = screen.getAllByRole("button");
  [a, b, c].forEach((node, i) => {
    node.getBoundingClientRect = () => new DOMRect(200 - i * 100, 0, 90, 90);
  });
  a.focus();
  expect(b.tabIndex).toBe(-1);
  fireEvent.keyDown(a, { key: "ArrowLeft" });
  expect(c).toHaveFocus();
  fireEvent.keyDown(c, { key: "ArrowLeft" });
  expect(a).toHaveFocus();
  view.rerender(board("native"));
  for (const node of [a, b, c]) expect(node).not.toHaveAttribute("tabindex");
});
