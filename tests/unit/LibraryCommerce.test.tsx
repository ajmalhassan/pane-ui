import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { it, expect, vi } from "vitest";
import {
  QuantityStepper,
  TileCollection,
  ContentTile,
  BoardLink,
  BoardButton,
} from "../../packages/react/src/index.js";

it("keeps Add mounted, enforces bounds and returns focus when Remove collapses", async () => {
  const user = userEvent.setup();
  const ref = createRef<HTMLButtonElement>();
  const submit = vi.fn((e) => e.preventDefault());
  function Demo() {
    const [value, set] = useState(0);
    return (
      <form onSubmit={submit}>
        <QuantityStepper
          ref={ref}
          value={value}
          onValueChange={set}
          label="Peaches"
          max={2}
        />
      </form>
    );
  }
  render(<Demo />);
  const plus = screen.getByRole("button", { name: "Add Peaches" });
  expect(screen.getAllByRole("button")).toEqual([plus]);
  expect(ref.current).toBe(plus);
  await user.tab();
  await user.keyboard("{Enter}");
  expect(plus).toHaveFocus();
  expect(plus).toHaveAccessibleName("Increase Peaches quantity");
  await user.keyboard("  ");
  expect(plus).toHaveAttribute("aria-disabled", "true");
  expect(screen.getByText("2")).toBeVisible();
  await user.tab({ shift: true });
  await user.keyboard("{Enter}");
  expect(screen.getByRole("button", { name: "Remove Peaches" })).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(plus).toHaveFocus();
  expect(plus).toHaveAccessibleName("Add Peaches");
  expect(submit).not.toHaveBeenCalled();
});
it("supports controlled, localized buttons, fixed zero and disabled state", () => {
  const change = vi.fn();
  const props = {
    value: 0,
    label: "Birnen",
    collapseAtZero: false,
    labels: { increase: "Mehr", decrease: "Weniger" },
    onValueChange: change,
  };
  const { rerender } = render(<QuantityStepper {...props} />);
  const minus = screen.getByRole("button", { name: "Weniger" });
  const plus = screen.getByRole("button", { name: "Mehr" });
  fireEvent.click(minus);
  fireEvent.click(plus);
  expect(change.mock.calls).toEqual([[1]]);
  rerender(<QuantityStepper {...props} disabled value={2} />);
  expect(plus).toBeDisabled();
  expect(minus).toBeDisabled();
});
it("rejects invalid quantities instead of silently altering a controlled value", () => {
  for (const value of [-1, NaN, 1.5, 3, Infinity]) {
    expect(() =>
      renderToString(
        <QuantityStepper
          label="Books"
          value={value}
          max={2}
          onValueChange={() => {}}
        />,
      ),
    ).toThrow(RangeError);
  }
});
it("separates navigation from the command, retains identity on reordering and removes exited controls from focus", async () => {
  const open = vi.fn();
  const add = vi.fn();
  const product = {
    id: "tea",
    content: (
      <ContentTile
        action={<QuantityStepper label="Tea" value={0} onValueChange={add} />}
      >
        <BoardLink href="/tea" onClick={open} context="$3" label="Tea" />
      </ContentTile>
    ),
  };
  const cart = {
    id: "cart",
    wide: true,
    content: <BoardButton label="Cart" />,
  };
  const tiles = [product, cart];
  const { rerender } = render(
    <TileCollection appear duration={0} items={tiles} />,
  );
  const link = screen.getByRole("link", { name: "Tea" });
  const plus = screen.getByRole("button", { name: "Add Tea" });
  expect(link).not.toContainElement(plus);
  fireEvent.click(plus);
  expect(open).not.toHaveBeenCalled();
  expect(add).toHaveBeenCalledWith(1);
  rerender(<TileCollection items={[cart, product]} />);
  expect(screen.getByRole("link")).toBe(link);
  const done = vi.fn();
  rerender(
    <TileCollection
      items={[cart, product]}
      show={false}
      duration={0}
      retainSpace
      onExited={done}
    />,
  );
  expect(done).toHaveBeenCalledTimes(1);
  expect(link).toBeInTheDocument();
  expect(link.closest("[inert]")).toHaveAttribute("aria-hidden", "true");
  expect(screen.queryByRole("link")).toBeNull();
  rerender(<TileCollection items={[cart, product]} show={false} />);
  expect(link).not.toBeInTheDocument();
});
it("refreshes only the live body, preserving the focused tile", () => {
  const cart = (n: number) => (
    <BoardButton updateKey={n} label="Cart">
      {n} items
    </BoardButton>
  );
  const { rerender } = render(cart(1));
  const button = screen.getByRole("button");
  button.focus();
  const old = screen.getByText("1 items");
  rerender(cart(2));
  expect(old).not.toBeInTheDocument();
  expect(button).toHaveFocus();
  expect(button).toHaveTextContent("2 items");
});
