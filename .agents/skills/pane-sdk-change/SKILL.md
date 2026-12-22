---
name: pane-sdk-change
description: Implement or review Pane UI library behavior across React web and React Native for Android and iOS. Use for a primitive, public prop or export, shared reducer, theme token, glyph, accessibility behavior, generated source or package parity issue.
---

# Change both SDKs

1. Read the [source map and setup](../../../docs/cross-sdk.md). State one observable outcome in terms of input, state and completion. Name the public import each consumer will exercise. Check each package's exports and the closest working pair.
2. Put the rule in the owner. Reuse a portable module when possible. For a new shared module check the generator's copy list **and** its import rewrites. Include generated files in ignore rules and the canonical input in mobile CI. Keep theme values in the token source. Avoid parallel constants for the same decision.
3. Write a regression for the rule and a consumer interaction for each affected renderer. Prefer user-visible state and accessible names. Check cancellation, disabled state and re-entry if the action is asynchronous. For a phone board, test Back followed by a different tile during the return, stale completion callbacks and focus after the second return. Check the smooth default and explicit version profiles.
4. Implement platform feedback at the edges. Match keyboard and focus behavior on web with touch, accessible actions and focus on native. Keep props consistent where the semantics match. Document any deliberate difference.
5. Rebuild the packages, refresh the Expo install and run the [affected checks](../../../docs/cross-sdk.md#verification). For a new public symbol exercise its real import in each consumer, check emitted types, update usage docs and run the package verifier. Explain the test coverage and any device gaps.

For a launcher destination use the [launcher workflow](../pane-launcher-screen/SKILL.md). For curves or frame timing use the [motion workflow](../pane-motion-study/SKILL.md).

For phone consumers, verify responsive spans with narrow parents and doubled text. Keep persisted spans intact. Exercise `PhoneChange` feedback during a failed action and focus after the trigger disappears. Go Home in the same handler as an immutable data update. Check the outgoing title and the returning board independently. When changing packaging, verify plain browser modules in Vite and server boundaries in Next. Keep module warnings visible.

Check single selection with `RadioGroup` in both package roots. Exercise controlled and local state, disabled choices and Back. From the bottom of a board, test `PhoneStart revealNew` with a new ID, a reorder and an unchanged return. Check the new tile is visible before another gesture. With `PhoneChange reveal`, verify the trailing recovery action at 200% text. Scroll only the enclosing screen and keep `followEnd` in control of conversations.
