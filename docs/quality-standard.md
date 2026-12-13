# Pane UI quality standard

A developer should be able to reproduce Start, then build a completely different product with the same public imports. A visitor should be able to finish a task in every demo. These are release criteria. Record exceptions and remaining manual checks in the [decision log](example-decisions.md).

## Acceptance checks

| Dimension                      | Evidence required                                                                                                                                                                                                                                                                                                |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Utility                        | Each example has a complete user journey, meaningful data, and an interaction test. Label local, simulated and persistent data accurately. No dead controls.                                                                                                                                                     |
| Tile purpose                   | Identify what each prominent tile reveals, what updates it and where it goes. Test that live state matches the destination, the primary action and sibling command are independent, and repeated presses keep their target.                                                                                      |
| Composition                    | Public React 19 exports and optional CSS work in Vite and a clean, typed Next.js App Router production build. Check server HTML, hydration, routing and form recovery with the packed library. No Next.js, deep imports, demo assets, router or storage policy in library code. Keep existing callers working.   |
| Visual fidelity                | Review actual narrow and wide renders. Preserve Start tile geometry and the shared perspective. Test text enlargement, long labels, wrapping, and no document overflow at 320 CSS pixels.                                                                                                                        |
| Design consistency             | A fresh consumer can build a screen from the agent guide and API manifest alone. Use a native page heading, shared spacing and the Theme font. Verify first render before hydration, theme overrides, 320px layouts and 200% text. Preserve each app’s identity through content, color and artwork.              |
| Motion                         | Back retraces entry. When switching tabs, inspect the outgoing and incoming panels together, reverse mid-slide and check the selection indicator. Focus returns to the origin. Respect reduced motion, pause repeating movement, avoid replaying entrances on content updates, and clean up background work.     |
| Accessibility                  | Native semantics first. Every action works by keyboard, with visible focus and a non-drag alternative. Test RTL, contrast, zoom, reduced motion, disabled and empty states. Run axe and browser journeys across Chromium, WebKit and Firefox. Check real screen readers, touch and high contrast before release. |
| Reliability                    | Validate invalid layouts and saved data. Handle interruption, empty results, recovery and reload. Test SSR, hydration and Strict Mode. Run unit and integration tests for regressions.                                                                                                                           |
| Performance                    | Keep core imports tree-shakeable. Measure gzip sizes against versioned budgets, justify new costs, defer heavy examples, and avoid new runtime dependencies where platform APIs suffice.                                                                                                                         |
| Developer and agent experience | One typed catalog, working copy controls, complete source plus setup, generated public API data, runnable recipes and a documented agent workflow. Compile examples outside the checkout and try a fresh build from the guides alone.                                                                            |
| Stewardship                    | Record compatibility decisions, asset provenance and release limits. Run type checking, lint, production builds, package checks and browser tests. Never treat an unverified manual check as passed.                                                                                                             |

## Reference interaction

Use [Airwaves](../examples/shared/AirwavesExample.tsx) as the reference for a board with one level of detail. Open Cedar Rain, tap the heart and go Back. The station should regain focus, the new count should leave the heart centered, and the tiles should return through the same edge in reverse order. The [browser check](../tests/e2e/start-airwaves.spec.ts) compares the animation endpoints and rotation origins for each tile, the title and the detail screen. The [starter checks](../tests/starter/examples.spec.ts) change the theme font across the gallery, including tile labels and counts.

Check interruptions in the [motion suite](../tests/e2e/start-motion.spec.ts). Pause a tile wave mid-turn and reverse history before it finishes. Compare each tile’s box and opacity on the last departing frame and the first returning frame. Repeat on the detail screen and verify that focus returns to the surviving destination. For tabs and keyed views, try three choices in a row. Check both panels, the viewport height and the underline at the handoff. A destination that never settles must never announce completion.

For each new example, pick one change a visitor can recognize on return. Test that journey through the public components, including reduced motion, and document any custom interaction the library could not express.

## Recurring release check

For each release candidate, require a [fresh-agent build](fresh-agent.md) using the packed library and public docs. Preserve the first attempt, review the complete journey, log gaps and verify the final candidate against its evidence record.

## Roadmap in execution order

1. Stress the existing board with Smart Home. Generalize layout and spatial focus, unify tokens and document component choices.
2. Prove the changes with unequal groups, spanning tiles, disabled controls and independent consumers.
3. Make a personal dashboard editable with reordering, resizing, pinning, keyboard controls, undo and opt-in persistence.
4. Exercise live content, pause and recovery with departures and a music collection.
5. Add analytics, a portfolio and a blog. Surface a selection on Start and connect every example to complete source and standalone builds.
6. Generate an API reference for tooling, ship an agent guide and test the documented path. Measure release readiness, including manual checks still needed.

## Current status

All six implementation steps have working examples in the checkout. See [decisions 09–24](example-decisions.md#2026-12-12--fifteen-examples-and-a-second-consumer) for results, costs and remaining manual release checks. Revisit each criterion when a new example exposes a limitation.
