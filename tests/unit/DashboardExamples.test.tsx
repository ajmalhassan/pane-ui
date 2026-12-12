import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, expect, it } from "vitest";
import { AnalyticsExample } from "../../examples/shared/AnalyticsExample";
import { HomeExample } from "../../examples/shared/HomeExample";

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});

it("applies a home scene and keeps device states and estimated load in sync", async () => {
  const user = userEvent.setup();
  render(<HomeExample />);
  const desk = screen.getByRole("button", { name: "Desk lamp" });
  const floor = screen.getByRole("button", { name: "Floor lamp" });
  const office = screen.getByRole("button", { name: "Work scene" });
  const plug = screen.getByRole("button", { name: "Smart plug" });
  expect(plug).toBeDisabled();
  expect(plug).toHaveAccessibleDescription("Offline");
  expect(floor).toHaveAttribute("aria-pressed", "true");
  await user.click(office);
  expect(office).toHaveAttribute("aria-pressed", "true");
  expect(desk).toHaveAttribute("aria-pressed", "true");
  expect(floor).toHaveAttribute("aria-pressed", "false");
  expect(screen.getByText("98 W")).toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent("Work scene applied");
  await user.click(desk);
  expect(desk).toHaveAttribute("aria-pressed", "false");
  expect(office).toHaveAttribute("aria-pressed", "false");
  expect(screen.getByText("90 W")).toBeInTheDocument();
});

it("commits a thermostat change, restores focus and discards a cancelled edit", async () => {
  const user = userEvent.setup();
  render(<HomeExample />);
  const thermostat = screen.getByRole("button", { name: "Thermostat" });
  await user.click(thermostat);
  const dialog = within(screen.getByRole("dialog", { name: "Thermostat" }));
  await user.click(dialog.getByRole("button", { name: "Lower temperature" }));
  await user.click(dialog.getByRole("button", { name: "Save temperature" }));
  expect(thermostat).toHaveAccessibleDescription("Set to 21 °C");
  await waitFor(() => expect(thermostat).toHaveFocus());
  await user.click(thermostat);
  await user.click(dialog.getByRole("button", { name: "Raise temperature" }));
  await user.click(dialog.getByRole("button", { name: "Cancel" }));
  expect(thermostat).toHaveAccessibleDescription("Set to 21 °C");
});

it("inspects delivery data across metrics and periods with matching table values", async () => {
  const user = userEvent.setup();
  render(<AnalyticsExample />);
  expect(screen.getByRole("status")).toHaveTextContent("Nov 28164 completed");
  const nov25 = screen.getByRole("button", { name: "Nov 25, 169 completed" });
  nov25.focus();
  await user.keyboard("{Enter}");
  expect(nov25).toHaveAttribute("aria-pressed", "true");
  const punctual = screen.getByRole("button", { name: "On time" });
  expect(punctual).toHaveAccessibleDescription("94.7%");
  await user.click(punctual);
  expect(screen.getByRole("status")).toHaveTextContent("Nov 2591.7% on time");
  expect(
    screen.getByRole("button", { name: "Nov 25, 91.7% on time" }),
  ).toHaveAttribute("aria-pressed", "true");
  await user.click(screen.getByRole("button", { name: "Late" }));
  expect(screen.getByRole("status")).toHaveTextContent("Nov 2514 late");
  await user.click(screen.getByRole("button", { name: "28 days" }));
  expect(punctual).toHaveAccessibleDescription("94.3%");
  expect(screen.getByText("3,876")).toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent("Nov 22–2857 late");
  await user.click(screen.getByText("View delivery data"));
  const week = within(
    screen.getByRole("row", { name: "Nov 15–21 1,012 94% 61" }),
  );
  expect(week.getByRole("cell", { name: "61" })).toBeInTheDocument();
});
