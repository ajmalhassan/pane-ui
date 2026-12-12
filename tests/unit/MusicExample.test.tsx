import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { MusicExample } from "../../examples/shared/MusicExample";

function stubAudioContext() {
  const sessions: FakeAudioContext[] = [];

  class FakeAudioContext {
    currentTime = 0;
    sampleRate = 100;
    destination = {};
    source = {
      onended: null as null | (() => void),
      buffer: null,
      connect: vi.fn(),
      disconnect: vi.fn(),
      start: vi.fn(),
    };
    createBuffer = vi.fn((_channels: number, length: number) => {
      const samples = new Float32Array(length);
      return { getChannelData: () => samples };
    });
    createBufferSource = () => this.source;
    close = vi.fn(async () => {});
    resume = vi.fn(async () => {});

    constructor() {
      sessions.push(this);
    }
  }

  vi.stubGlobal("AudioContext", FakeAudioContext);
  return sessions;
}

afterEach(() => vi.unstubAllGlobals());

it("plays a record only after Play, resumes from the paused position and closes audio on album change", async () => {
  const sessions = stubAudioContext();
  const user = userEvent.setup();
  render(<MusicExample />);
  const transit = screen.getByRole("button", { name: "Transit" });
  transit.focus();
  await user.keyboard("{Enter}");

  expect(screen.getByRole("heading", { name: "Transit" })).toHaveFocus();
  expect(sessions).toHaveLength(0);
  await user.click(screen.getByRole("button", { name: /Inbound lights/ }));
  expect(screen.getByRole("status")).toHaveTextContent(
    "Selected Inbound lights",
  );
  expect(sessions).toHaveLength(0);

  await user.click(screen.getByRole("button", { name: "Play" }));
  expect(screen.getByRole("status")).toHaveTextContent(
    "Playing Inbound lights",
  );
  expect(sessions[0].source.start).toHaveBeenCalledWith(0, 0);
  const samples =
    sessions[0].createBuffer.mock.results[0].value.getChannelData();
  expect(samples.some((sample: number) => Math.abs(sample) > 0.04)).toBe(true);
  sessions[0].currentTime = 3;
  await user.click(screen.getByRole("button", { name: "Pause" }));
  expect(sessions[0].close).toHaveBeenCalledOnce();
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "3");

  await user.click(screen.getByRole("button", { name: "Resume" }));
  expect(sessions[1].source.start).toHaveBeenCalledWith(0, 3);
  await user.click(screen.getByRole("button", { name: "Daybreak" }));
  expect(sessions[1].close).toHaveBeenCalledOnce();
  expect(screen.getByRole("status")).toHaveTextContent("Selected Window open");
  await user.click(screen.getByRole("button", { name: "Back to records" }));
  expect(screen.getByRole("button", { name: "Daybreak" })).toHaveFocus();
  expect(screen.queryByRole("button", { name: "Play" })).toBeNull();
});

it("marks naturally completed tracks and releases playback on unmount", async () => {
  const sessions = stubAudioContext();
  const user = userEvent.setup();
  const view = render(<MusicExample />);
  await user.click(screen.getByRole("button", { name: "Groundwork" }));
  await user.click(screen.getByRole("button", { name: "Play" }));
  act(() => sessions[0].source.onended?.());
  expect(screen.getByRole("status")).toHaveTextContent("Finished Dry soil");
  expect(sessions[0].close).toHaveBeenCalledOnce();

  await user.click(screen.getByRole("button", { name: "Play" }));
  expect(sessions[1].source.start).toHaveBeenCalledWith(0, 0);
  view.unmount();
  expect(sessions[1].source.onended).toBeNull();
  expect(sessions[1].close).toHaveBeenCalledOnce();
});

it("keeps browsing available when the browser has no Web Audio", async () => {
  vi.stubGlobal("AudioContext", undefined);
  const user = userEvent.setup();
  render(<MusicExample />);
  await user.click(screen.getByRole("button", { name: "Transit" }));
  await user.click(screen.getByRole("button", { name: "Play" }));
  expect(screen.getByRole("alert")).toHaveTextContent(
    /previews are unavailable/,
  );
  await user.click(screen.getByRole("button", { name: /Inbound lights/ }));
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent(
    "Selected Inbound lights",
  );
});
