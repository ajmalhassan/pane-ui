import { expect, it } from "vitest";
import {
  candidateIdentity,
  checkReview,
  reviewTemplate,
} from "../../scripts/agent-review.mjs";

const pack = {
  name: "@pane-ui/react",
  version: "1.0.0-test",
  integrity: "sha512-example",
};
const docs = [
  ["docs/pivot.mdx", "First guide"],
  ["agent.md", "Guide for agents"],
];
const candidate = candidateIdentity(pack, docs);

function reviewed() {
  const draft = reviewTemplate(candidate);
  return {
    ...draft,
    brief: "Book two adjacent seats and change the reservation.",
    reviewer: "Test reviewer",
    agent: "Test agent",
    decision: "Fixture only",
    evidence: "Fixture only",
    checks: Object.fromEntries(Object.keys(draft.checks).map((k) => [k, true])),
  };
}

it("accepts a completed review only for the same package and public guides", () => {
  expect(() => checkReview(candidate, reviewed())).not.toThrow();
  for (const changed of [
    candidateIdentity({ ...pack, version: "1.0.1-test" }, docs),
    candidateIdentity({ ...pack, integrity: "sha512-new" }, docs),
    candidateIdentity(pack, docs.slice(0, 1)),
    candidateIdentity(pack, [["docs/pivot.mdx", "Revised"], docs[1]]),
  ]) {
    expect(() => checkReview(changed, reviewed())).toThrow(/changed/);
  }
});

it("rejects blank drafts, missing evidence and unchecked criteria", () => {
  expect(() => checkReview(candidate, reviewTemplate(candidate))).toThrow(
    /brief/,
  );
  expect(() =>
    checkReview(candidate, { ...reviewed(), evidence: " " }),
  ).toThrow(/evidence/);
  for (const key of Object.keys(reviewTemplate(candidate).checks)) {
    const review = reviewed();
    review.checks[key] = false;
    expect(() => checkReview(candidate, review)).toThrow(key);
    delete review.checks[key];
    expect(() => checkReview(candidate, review)).toThrow(key);
  }
});
