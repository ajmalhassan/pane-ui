import { afterEach, expect, it, vi } from "vitest";
import { resumeAudio } from "../../examples/shared/resumeAudio";

afterEach(() => vi.useRealTimers());

it("releases the pending playback state if no output device responds", async () => {
  vi.useFakeTimers();
  const context = { resume: () => new Promise<void>(() => {}) } as AudioContext;
  const failed = expect(resumeAudio(context)).rejects.toThrow("Audio output");
  await vi.advanceTimersByTimeAsync(4000);
  await failed;
  expect(vi.getTimerCount()).toBe(0);
});

it("clears the deadline when the output starts", async () => {
  vi.useFakeTimers();
  await resumeAudio({ resume: async () => {} } as AudioContext);
  expect(vi.getTimerCount()).toBe(0);
});
