import { expect, it } from "vitest";
import {
  startAxis,
  startOffset,
  startTarget,
  startEase,
} from "../../packages/react/src/startMotion";
it("normalizes lock, drag and release decisions to the viewport", () => {
  for (const width of [240, 480, 960]) {
    expect(startAxis(width * 0.02, 0, width)).toBe("pending");
    expect(startAxis(width * 0.04, width * 0.08, width)).toBe("vertical");
    expect(startAxis(width * 0.04, 0, width)).toBe("horizontal");
    expect(startTarget(0, -width * 0.24, 0, width)).toBe(0);
    expect(startTarget(0, -width * 0.26, 0, width)).toBe(1);
    expect(startTarget(1, width * 0.12, width * 0.001, width)).toBe(0);
    expect(startTarget(0, -width * 0.12, -width * 0.001, width)).toBe(1);
    expect(startTarget(0, -width * 0.4, width * 0.002, width)).toBe(0);
    expect(startTarget(1, -width * 0.8, -1, width)).toBe(1);
    expect(startOffset(0, -width * 0.5, width)).toBe(0.5);
    expect(startOffset(0, width * 0.3, width)).toBeCloseTo(-0.1);
    expect(startOffset(1, -width * 0.3, width)).toBeCloseTo(1.1);
  }
});
it("settles without overshoot", () => {
  expect(startEase(0)).toBeCloseTo(0);
  expect(startEase(0.5)).toBeCloseTo(0.95257, 4);
  expect(startEase(1)).toBeCloseTo(1);
});
