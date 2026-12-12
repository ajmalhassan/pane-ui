import assert from "node:assert/strict";
import { createHash } from "node:crypto";

export function candidateIdentity(pack, docs) {
  // Include the paths so moving or removing a guide invalidates the review too.
  const docsHash = createHash("sha256")
    .update(JSON.stringify(docs))
    .digest("hex");
  return {
    package: pack.name,
    version: pack.version,
    integrity: pack.integrity,
    docsHash,
  };
}

export function reviewTemplate(candidate) {
  return {
    candidate,
    brief: "",
    agent: "",
    reviewer: "",
    decision: "",
    evidence: "",
    checks: {
      isolatedConsumer: false,
      productionBuild: false,
      completeJourney: false,
      visualAndReflow: false,
      motionAndFocus: false,
      accessibility: false,
      blockersResolved: false,
    },
  };
}

export function checkReview(candidate, review) {
  const template = reviewTemplate(candidate);
  assert.deepEqual(
    review.candidate,
    candidate,
    "Package or public docs changed. Repeat the fresh-agent review.",
  );
  for (const key of Object.keys(template)) {
    if (typeof template[key] === "string") {
      assert(
        typeof review[key] === "string" && review[key].trim(),
        `Missing review field: ${key}`,
      );
    }
  }
  for (const key of Object.keys(template.checks)) {
    assert.equal(
      review.checks?.[key],
      true,
      `Incomplete fresh-agent check: ${key}`,
    );
  }
}
