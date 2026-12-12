# Pane UI example decisions

## 2026-12-12 · Start and the first six examples

**Goal.** A plain React application can reproduce the homepage, down to its group layout, independently flipping contacts, reversible app transitions and interactive Lumia. A developer can lift a smaller example without importing Next.js, site components or unpublished source paths.

### What we chose to build

We already had a form and a mail client. The gaps were continuous updates, an editable collection with recovery, a time-based workflow, and proof that the real homepage works outside the site. Each choice has a user task and a way to verify it.

| Example                                               | User task                              | What it tests                                                                          | Verification                                                                                   |
| ----------------------------------------------------- | -------------------------------------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| [Start](../examples/shared/start/StartExample.tsx)    | Open a tile, use Back, enter the phone | A shared perspective, independent artwork, native links, focus and history             | Compare the original board at 15 widths. Test reduced motion, rapid activation and deep links. |
| [Pocket Beats](../examples/shared/BeatExample.tsx)    | Program eight steps and play a loop    | A dense matrix of named toggle buttons that updates without restarting entrance motion | Edit by keyboard, adjust tempo, load a preset, play and stop.                                  |
| [Weekend planner](../examples/shared/PackExample.tsx) | Choose a trip and pack a bag           | Full-face artwork, progress, descriptive validation and undo                           | Reject duplicate items, restore removed items and keep each trip independent.                  |
| [Focus timer](../examples/shared/FocusExample.tsx)    | Choose a length and finish a task      | Native disabled states, pause and progress after background throttling                 | Fast-forward a clock through pause and completion. Check one history entry.                    |
| [Settings](../examples/shared/SettingsExample.tsx)    | Save a profile and restore a draft     | Form errors, theme selection and confirmation                                          | Save, edit and reset.                                                                          |
| [Inbox](../examples/shared/InboxExample.tsx)          | Find mail and compose a message        | Search, empty states, dialog focus and a local send flow                               | Submit through the dialog and open the sent message.                                           |

### Decisions and fixes

| ID                      | Finding                                                                                                                                                                        | Decision and consequence                                                                                                                                                                                                                                                                                                                                                                |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01 · Layout             | Start reached through animated wrappers with eleven descendant selectors. Its second caption assumed text would never grow.                                                    | `TileBoard` accepts rectangular maps and validates IDs, dimensions and holes. One `TileSequence` supplies the camera. Container queries handle stacking. The second heading follows the spacer track when text reflows. Existing `TileGrid` behavior stays intact.                                                                                                                      |
| 02 · Semantics          | Start needs real destinations. Pads, presets and trip selectors are actions.                                                                                                   | `BoardLink` requires a destination. `BoardButton` defaults to a non-submitting button. Both use the same artwork, body and caption layout. The artwork slot is inert. Keep essential information in the accessible name or description.                                                                                                                                                 |
| 03 · Motion             | Decorative flips and focus restoration were private to the site.                                                                                                               | `TileMosaic`, `FlipArtwork` and `TileMotion` share one pause policy. The public `useTileNavigation` hands off between board and detail on completion, tracks the latest request and restores focus by key. The host owns URLs, history and modified clicks.                                                                                                                             |
| 04 · Packaging          | A local import can hide missing exports. The Vite example also declared a different Node version and its SVG prop type leaked a second React ref identity.                     | Use Node 24, public imports and a ref-free SVG prop type. Compile every shared app outside the checkout against the packed tarball. Keep board styling in the optional `tiles.css` export. Monitor JS and CSS separately in the bundle gate.                                                                                                                                            |
| 05 · Keyboard and sound | Thirty-two consecutive Tab stops made editing a beat cumbersome. Timer callbacks can drift.                                                                                    | Use one tab stop with arrow navigation and Space. Schedule short notes with Web Audio after user activation. Close the context on stop, hide or unmount. The focus timer measures against a deadline. Keep audio, timekeeping and local data in the examples.                                                                                                                           |
| 06 · Source fidelity    | A single TSX snippet omitted styles, validation helpers and the phone implementation.                                                                                          | [The catalog](../examples/shared/catalog.ts) drives discovery and a fixed file allowlist. Every example serves a setup guide and source as Markdown. The browser suite compares each listed file with the checkout and tests clipboard denial. Start uses the same React files in both hosts. Third-party [demo images](../public/images/start/README.md) stay outside the npm package. |
| 07 · Regression tests   | The old flip test assumed an element tag. WebKit could focus Cancel before the popover had finished placing initial focus.                                                     | Target the rotor class and keep delay and transform assertions. Wait for the combobox to receive focus on reopening. The isolated WebKit case went from four failures in six runs to six passes.                                                                                                                                                                                        |
| 08 · Dialog names       | In two Firefox workshop traces, a server-rendered closed dialog retained an ID reference different from the title that mounted on open. Both dialogs were visible but unnamed. | Install generated ARIA references with the panel and retain them through exit. The [regression test](../tests/unit/LibraryDialog.test.tsx) covers closed server markup, open name and description, and cleanup. The traces establish the mismatched IDs, not why the server and client generated different IDs.                                                                         |

### Questions after the first six examples

1. **More than two groups.** The first board API supports one or two equally sized groups. Try a dashboard with three unequal groups before choosing between independent boards, new breakpoints or an extended map API.
2. **Keyboard movement.** The sequencer owns its rectangular arrow navigation. A second grid with spans or disabled cells would justify extracting a reusable navigation helper. Keep ordinary link boards in native tab order.
3. **Saving and sharing.** These examples deliberately use page-local data. A future recipe could serialize a beat into a shareable URL or persist lists with a clear reset action. Keep storage opt-in.
4. **Release checks.** The new exports require a local build until published. Verify keyboard and screen reader behavior manually, try high contrast on a physical device and listen on mobile audio hardware. Browser automation covers the playback lifecycle and visuals, not subjective audio quality.

### Where to verify

- [Board unit tests](../tests/unit/LibraryBoard.test.tsx) cover composition, invalid layouts, translated motion labels and focus.
- [Gallery tests](../tests/e2e/start-examples.spec.ts) cover interactions, source matching, copy recovery, reflow and automated accessibility at 320 and 1280 pixels.
- [Start reflow](../tests/e2e/start-reflow.spec.ts) checks proportions, doubled text and spacing. [Start navigation](../tests/e2e/start.spec.ts) checks transitions and history.
- [The package verifier](../scripts/verify-package.mjs) installs the tarball in a clean consumer. [Bundle checks](../scripts/measure-library.mjs) guard the board import against unrelated floating UI code.

The visual comparison used the pre-extraction Chromium reference and reduced motion. All 15 app views matched. Of 17 Start captures including hover and focus, 13 matched byte for byte. The remaining four differed by at most one channel value at group-heading edges. Tile geometry and artwork were unchanged.

### First pass verification

All 549 unit tests passed. Across Chromium, Firefox and WebKit, 413 browser tests passed. Three platform-specific cases were skipped (native touch simulation in Firefox and WebKit, forced colors in WebKit). The standalone Vite build ran all six examples at 320, 768 and 1440 pixels without horizontal overflow. Opening Settings inside the phone and returning to Start restored focus to the phone tile.

Type checking, library lint, both production builds, the package consumer check and bundle budgets passed. The manual device and audio checks above remain open.


## 2026-12-12 · Fifteen examples and a second consumer

The [quality standard](quality-standard.md) defines the acceptance criteria. Decisions 09–12 revisit the first three questions above. The fourth stays open until the manual checks are complete.

### 09 · Unequal groups and readable labels

[Smart home](../examples/shared/HomeExample.tsx) uses three rooms of different widths. The first board rejected the layout and could hide the room names when stacked. Each group now uses its own grid map under a shared perspective. The board supports container breakpoints at 540, 810 and 1080 pixels. Use `captions="always"` when labels identify rooms. Start keeps its automatic captions, compact mobile treatment and existing artwork.

### 10 · Spatial keyboard navigation

[Pocket Beats](../examples/shared/BeatExample.tsx) assumed eight columns. The rooms have wide tiles, unavailable devices and a different layout after stacking. [useSpatialNavigation](../packages/react/src/useSpatialNavigation.ts) uses rendered positions and a roving tab stop. It skips unavailable controls, updates on layout changes and restores the original tab order on cleanup. Keep native tabbing on ordinary collections of links. The board opts into spatial navigation only when requested.

### 11 · Editing, persistence and sharing

[Personal dashboard](../examples/shared/DashboardExample.tsx) needs keyboard edits, pointer dragging, resizing, pinning, undo and explicit save. [Three pure functions](../packages/react/src/TileEditor.ts) apply edits, place spans and validate restored layouts against a known catalog. Apps choose their controls, history, movement animation and persistence. The dashboard saves only when asked and can clear the saved layout. Browser tests drag a tile, undo, edit with Enter, save, reload and reset. Pocket Beats shares a validated pattern and tempo in a URL. Following it leaves audio stopped.

### 12 · Live content and interruption

[Departures](../examples/shared/DeparturesExample.tsx) keeps the last good rows during a failed refresh. Its longer advisory needed content-based sizing. [useTileActivity](../packages/react/src/useTileActivity.ts) exposes visibility and motion preferences separately so a user who reduces motion can still get data. Loading, pause, retry and data freshness belong to the host. [Nearfield](../examples/shared/MusicExample.tsx) generates its previews with Web Audio on request. No music service or audio files are needed.

### 13 · What belongs in the library

[Field Notes](../examples/shared/BlogExample.tsx) and [Studio Nila](../examples/shared/PortfolioExample.tsx) test reading, search and returning focus from a case study. [Delivery analytics](../examples/shared/AnalyticsExample.tsx) pairs its chart with a data table. [Field Atlas](../examples/shared/ProjectsExample.tsx) tests task validation, stage changes and undo. [Counterform](../examples/shared/ShopExample.tsx) tests a cart and local checkout without payment data. Keep the chart, stories, cart and task models in examples. No charting, commerce or drag dependency was added.

### 14 · Learning from a clean consumer

A separate consumer built a meeting-room board from the guide and generated manifest. The offline trial used cached dependencies. The [package verifier](../scripts/verify-package.mjs) then installed the actual tarball in a fresh React project, checked types and server rendering, and compiled all examples and seven guide snippets. The [agent guide](../skills/pane-ui/SKILL.md) includes an editable example. Use `/api.json` or `@pane-ui/react/api.json` for export names and signatures, and `/examples/<id>/source.md` for complete recipes.

### 15 · Bundle cost

The board scenario grew from 4,619 to 5,886 gzip bytes with the new layout and optional keyboard support. The complete export scenario grew from 37,638 to 39,605. The board and full gzip limits changed from 4,950 to 6,250 and 39,000 to 40,960 respectively. New isolated checks measure editor helpers at 936 of 1,050 bytes and spatial navigation at 1,207 of 1,350. Keep watching motion at 2,747 of 2,750. See the [reproducible measurements](library-support.md#bundle-budgets).

### 16 · Discovery and source fidelity

Start features four examples and a **View more** link. The [catalog](../examples/shared/catalog.ts) drives the filterable gallery, source allowlist and standalone starter. Lazy loading keeps unrelated demos out of each route's initial execution. An initial test matched both the analytics disclosure and its source listing. The test now selects the exact disclosure text. A final visual review caught long descriptions running into the card arrow. A browser check now measures the clearance on every card. A separate source check compares each file with the checkout.

### Second pass verification

- 577 unit tests passed. Type checking, library lint, Next and Vite production builds, the packed React consumer, and all eleven bundle measurements passed. The Next build still warns about legacy CSS alignment, a portfolio effect cleanup and metadata base resolution.
- 445 browser checks passed across desktop Chromium, mobile Chromium emulation, Firefox and WebKit. Three platform checks were skipped. Native Panorama touch injection requires Chromium, and WebKit lacks forced-colors emulation. One WebKit redirect timed out in the first run and passed in the full rerun without a code change. Monitor it for recurrence.
- Each example passed the automated accessibility scan at 320 and 1280 CSS pixels. The standalone [Vite checks](../tests/starter/examples.spec.ts) passed for all fifteen examples at 320, 768 and 1440 pixels, including focus return from the nested phone. The workflow now runs these checks after building the starter. These are local results. The hosted Linux workflow has yet to run.

### Remaining release work

- Run the [manual device checks](library-support.md#manual-release-gates--not-yet-completed), including real screen readers, touch, keyboard and high contrast. Listen on mobile hardware and verify audio interruption and return from the background.
- Recheck the release tarball and guides when choosing a package version. The new APIs require the local build until published.
