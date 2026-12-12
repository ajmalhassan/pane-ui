import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { StrictMode, useState } from "react";
import { expect, it, vi } from "vitest";
import {
  TileHub,
  Transition,
  type TileHubGroup,
} from "../../packages/react/src/index";
import { mixes } from "../../examples/shared/airwaves/radio";

const command = vi.fn();
const groups: TileHubGroup[] = [
  {
    rows: ["play play", "a b"],
    items: [
      { id: "play", label: "Play", onClick: command },
      { id: "a", label: "west", detail: "waves" },
      { id: "b", label: "east", detail: "rain" },
    ],
  },
];
function Hub() {
  const [value, setValue] = useState<string | null>(null);
  return (
    <TileHub
      heading="radio"
      value={value}
      onValueChange={setValue}
      groups={groups}
    />
  );
}
it("ships a visible board or the selected screen in server HTML", () => {
  expect(renderToString(<Hub />)).toContain('aria-label="Play"');
  const html = renderToString(
    <TileHub
      heading="radio"
      level={2}
      value="b"
      onValueChange={vi.fn()}
      groups={groups}
    />,
  );
  expect(html).toContain("<h2");
  expect(html).toContain("rain");
  expect(html).not.toContain('aria-label="Play"');
});
it("keeps commands local and focuses the heading and original destination across remounts", async () => {
  render(
    <StrictMode>
      <Hub />
    </StrictMode>,
  );
  const play = screen.getByRole("button", { name: "Play" });
  play.focus();
  fireEvent.click(play);
  expect(command).toHaveBeenCalledTimes(1);
  expect(play).toHaveFocus();
  fireEvent.click(screen.getByRole("button", { name: "west" }));
  await waitFor(() =>
    expect(screen.getByRole("heading", { name: "west" })).toHaveFocus(),
  );
  fireEvent.click(screen.getByRole("button", { name: "Back" }));
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "west" })).toHaveFocus(),
  );
});
it("accepts external changes, including invalid IDs and command IDs", async () => {
  const view = (value: string) => (
    <TileHub
      heading="radio"
      value={value}
      onValueChange={vi.fn()}
      groups={groups}
    />
  );
  const { rerender } = render(view("a"));
  rerender(view("b"));
  await waitFor(() =>
    expect(screen.getByRole("heading", { name: "east" })).toHaveFocus(),
  );
  rerender(view("unknown"));
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "east" })).toHaveFocus(),
  );
  rerender(view("play"));
  expect(screen.getByRole("heading", { name: "radio" })).toBeVisible();
});
it("retains only inert layout through a sibling exit", () => {
  const content = (show: boolean) => (
    <Transition show={show} retainSpace>
      <button>Run</button>
    </Transition>
  );
  const { rerender } = render(content(true));
  const button = screen.getByRole("button");
  rerender(content(false));
  expect(button).not.toBeVisible();
  expect(button.parentElement).toHaveAttribute("inert");
  expect(button.parentElement).not.toHaveAttribute("hidden");
  rerender(content(true));
  expect(button).toBeVisible();
});
it("keeps valid stations when other stored mixes are corrupt", () => {
  expect(mixes("{")).toEqual(mixes());
  expect(
    mixes(
      '{"coast":{"saved":true,"levels":[1,2,3]},"train":{"saved":"true","levels":[-1,0,101]}}',
    ),
  ).toEqual({ ...mixes(), coast: { saved: true, levels: [1, 2, 3] } });
});
