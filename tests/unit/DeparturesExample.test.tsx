import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { DeparturesExample } from "../../examples/shared/DeparturesExample";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

function advance(ms: number) {
  act(() => vi.advanceTimersByTime(ms));
}

it("preserves the last flight schedule during a failed update and recovers on retry", () => {
  render(<DeparturesExample />);
  expect(screen.getByRole("status")).toHaveTextContent("Loading");
  advance(600);
  expect(screen.getByRole("status")).toHaveTextContent("14:00");
  expect(screen.getByRole("table")).toBeInTheDocument();

  advance(10_000);
  expect(screen.getByRole("status")).toHaveTextContent("Checking for updates");
  advance(600);
  expect(screen.getByRole("status")).toHaveTextContent("14:06");
  expect(screen.getByText("Departed")).toBeInTheDocument();

  advance(10_000);
  advance(600);
  expect(screen.getByRole("status")).toHaveTextContent(
    "Showing the last update from 14:06",
  );
  expect(screen.getByText("Departed")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Retry feed" }));
  advance(600);
  expect(screen.getByRole("status")).toHaveTextContent("Updated at 14:12");
  expect(
    within(screen.getByRole("row", { name: /Dublin/ })).getByText("Boarding"),
  ).toBeInTheDocument();
});

it("pauses the simulator, filters flights and clears an empty search", () => {
  render(<DeparturesExample />);
  advance(600);
  fireEvent.click(
    screen.getByRole("button", { name: "Pause automatic updates" }),
  );
  advance(20_000);
  expect(screen.getByRole("status")).toHaveTextContent(
    "14:00 local time. Automatic updates paused.",
  );
  const helsinki = screen.getByRole("row", { name: /Helsinki/ });
  const list = screen.getByRole("table", { name: "Flight schedule" });
  const disrupted = screen.getByRole("button", { name: "Disrupted" });
  disrupted.focus();
  fireEvent.click(disrupted);
  expect(disrupted).toHaveFocus();
  expect(screen.getByRole("table")).toBe(list);
  expect(screen.getByRole("row", { name: /Helsinki/ })).toBe(helsinki);
  expect(screen.queryByRole("row", { name: /Dublin/ })).not.toBeInTheDocument();
  fireEvent.change(screen.getByRole("searchbox", { name: "Find a flight" }), {
    target: { value: "Oslo" },
  });
  expect(
    screen.getByText("No flights match your filters."),
  ).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
  expect(
    screen.getByRole("searchbox", { name: "Find a flight" }),
  ).toHaveFocus();
  expect(screen.getByRole("row", { name: /Dublin/ })).toBeInTheDocument();
  fireEvent.click(
    screen.getByRole("button", { name: "Resume automatic updates" }),
  );
  advance(10_000);
  advance(600);
  expect(screen.getByRole("status")).toHaveTextContent("Updated at 14:06");
});
