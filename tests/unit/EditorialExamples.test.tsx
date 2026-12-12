import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { BlogExample } from "../../examples/shared/BlogExample";
import { PortfolioExample } from "../../examples/shared/PortfolioExample";

it("searches Field Notes, reads and saves a story, and restores the filtered list and focus", async () => {
  const user = userEvent.setup();
  render(<BlogExample />);
  await user.click(screen.getByRole("button", { name: "Places" }));
  const search = screen.getByRole("searchbox", { name: "Search stories" });
  await user.type(search, "bakery");
  expect(screen.getByRole("status")).toHaveTextContent("1 story");
  const title = "The city after the last train";
  await user.click(screen.getByRole("button", { name: title }));
  expect(screen.getByRole("heading", { name: title })).toHaveFocus();
  expect(screen.getByText(/At 12:43 the last train pulls out/)).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Save story" }));
  expect(
    screen.getByRole("button", { name: "Save story", pressed: true }),
  ).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Back to stories" }));
  expect(screen.getByRole("button", { name: title })).toHaveFocus();
  expect(screen.getByRole("searchbox", { name: "Search stories" })).toHaveValue(
    "bakery",
  );
  await user.click(screen.getByRole("button", { name: "Saved" }));
  expect(screen.getByRole("button", { name: title })).toBeVisible();
  await user.click(screen.getByRole("button", { name: title }));
  await user.click(screen.getByRole("button", { name: "Save story" }));
  await user.click(screen.getByRole("button", { name: "Back to stories" }));
  expect(
    screen.getByRole("searchbox", { name: "Search stories" }),
  ).toHaveFocus();
  expect(screen.getByRole("status")).toHaveTextContent("0 stories");
  await user.click(screen.getByRole("button", { name: "Show all stories" }));
  expect(screen.getByRole("status")).toHaveTextContent("4 stories");
});

it("opens distinct Studio Nila case studies and returns focus to their project cards", async () => {
  const user = userEvent.setup();
  const dialogPrototype = HTMLDialogElement.prototype;
  const showModal = dialogPrototype.showModal;
  const close = dialogPrototype.close;
  dialogPrototype.showModal = function () {
    this.open = true;
  };
  dialogPrototype.close = function () {
    this.open = false;
  };

  try {
    render(<PortfolioExample />);
    const radio = screen.getByRole("button", { name: "View Common Frequency" });
    radio.focus();
    await user.keyboard("{Enter}");
    const radioCaseStudy = screen.getByRole("dialog", {
      name: "Common Frequency",
    });
    expect(
      within(radioCaseStudy).getByText(/six evening-program posters/),
    ).toBeVisible();
    expect(
      within(radioCaseStudy).getByRole("button", { name: "Close project" }),
    ).toHaveFocus();
    await user.click(
      within(radioCaseStudy).getByRole("button", { name: "Close project" }),
    );
    expect(radio).toHaveFocus();

    const transit = screen.getByRole("button", { name: "View Night Service" });
    await user.click(transit);
    const transitCaseStudy = screen.getByRole("dialog", {
      name: "Night Service",
    });
    expect(
      within(transitCaseStudy).getByText(/two-sided route map/),
    ).toBeVisible();
    fireEvent(transitCaseStudy, new Event("cancel", { cancelable: true }));
    expect(transit).toHaveFocus();
  } finally {
    if (showModal) dialogPrototype.showModal = showModal;
    else Reflect.deleteProperty(dialogPrototype, "showModal");
    if (close) dialogPrototype.close = close;
    else Reflect.deleteProperty(dialogPrototype, "close");
  }
});
