import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it } from "vitest";
import { ShopExample } from "../../examples/shared/ShopExample";

const dialogPrototype = HTMLDialogElement.prototype;
const nativeShowModal = dialogPrototype.showModal;
const nativeClose = dialogPrototype.close;

beforeEach(() => {
  dialogPrototype.showModal = function () {
    this.open = true;
  };
  dialogPrototype.close = function () {
    this.open = false;
  };
});

afterEach(() => {
  if (nativeShowModal) dialogPrototype.showModal = nativeShowModal;
  else Reflect.deleteProperty(dialogPrototype, "showModal");
  if (nativeClose) dialogPrototype.close = nativeClose;
  else Reflect.deleteProperty(dialogPrototype, "close");
});

it("filters products, adjusts quantities, confirms a simulated receipt and resets the shop", async () => {
  const user = userEvent.setup();
  render(<ShopExample />);
  const filter = screen.getByRole("combobox", { name: "Category" });
  const tray = screen.getByRole("button", { name: "Add Pebble Tray to cart" });
  await user.selectOptions(filter, "Storage");
  expect(filter).toHaveFocus();
  expect(screen.getByRole("button", { name: "Add Pebble Tray to cart" })).toBe(
    tray,
  );

  expect(screen.queryByRole("button", { name: "Arc Lamp, $58.00" })).toBeNull();
  await user.click(tray);
  await user.click(
    screen.getByRole("button", { name: "Add Loop Cup to cart" }),
  );
  const cartControl = screen.getByRole("button", { name: "Cart (2)" });
  await user.click(cartControl);

  const cart = screen.getByRole("dialog", { name: "Your cart" });
  expect(within(cart).getByRole("status")).toHaveTextContent("Subtotal $42.00");
  await user.click(
    within(cart).getByRole("button", { name: "Increase Pebble Tray quantity" }),
  );
  expect(within(cart).getByRole("status")).toHaveTextContent("Subtotal $60.00");
  expect(
    within(cart).getByRole("button", { name: "Increase Pebble Tray quantity" }),
  ).toHaveFocus();
  await user.click(
    within(cart).getByRole("button", { name: "Decrease Pebble Tray quantity" }),
  );
  await user.click(
    within(cart).getByRole("button", { name: "Remove Loop Cup" }),
  );
  expect(within(cart).getByRole("status")).toHaveTextContent("Subtotal $18.00");
  expect(
    within(cart).getByRole("button", { name: "Continue shopping" }),
  ).toHaveFocus();

  await user.click(
    within(cart).getByRole("button", { name: "Place demo order" }),
  );
  const receipt = screen.getByRole("dialog", { name: "Demo order confirmed" });
  expect(receipt).toHaveAccessibleDescription(/Nothing was charged or shipped/);
  expect(
    within(receipt).getByRole("list", { name: "Receipt items" }),
  ).toHaveTextContent("Pebble Tray");
  expect(within(receipt).getByRole("status")).toHaveTextContent(
    "Order total $18.00",
  );
  expect(within(receipt).getByText("Demo order confirmed")).toHaveFocus();

  await user.click(within(receipt).getByRole("button", { name: "Start over" }));
  expect(screen.getByRole("button", { name: "Cart (0)" })).toHaveFocus();
  expect(filter).toHaveValue("All products");
  expect(
    screen.getByRole("button", { name: "Arc Lamp, $58.00" }),
  ).toBeVisible();
});

it("removes the final item, shows the empty cart and supports returning by Escape", async () => {
  const user = userEvent.setup();
  render(<ShopExample />);
  await user.click(
    screen.getByRole("button", { name: "Add Daily Grid to cart" }),
  );
  const cartControl = screen.getByRole("button", { name: "Cart (1)" });
  await user.click(cartControl);
  const cart = screen.getByRole("dialog", { name: "Your cart" });
  expect(
    within(cart).getByRole("button", { name: "Decrease Daily Grid quantity" }),
  ).toHaveAttribute("aria-disabled", "true");

  await user.click(
    within(cart).getByRole("button", { name: "Remove Daily Grid" }),
  );
  expect(
    within(cart).getByRole("heading", { name: "Your cart is empty" }),
  ).toBeVisible();
  expect(
    within(cart).queryByRole("button", { name: "Place demo order" }),
  ).toBeNull();
  fireEvent(cart, new Event("cancel", { cancelable: true }));
  expect(screen.getByRole("button", { name: "Cart (0)" })).toHaveFocus();
});
