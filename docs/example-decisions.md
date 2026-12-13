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
- Each example passed the automated accessibility scan at 320 and 1280 CSS pixels. The standalone [Vite checks](../tests/starter/examples.spec.ts) passed for all fifteen examples at 320, 768 and 1440 pixels, including focus return from the nested phone. The workflow now runs these checks after building the starter. See decision 20 for the subsequent hosted run.

## 2026-12-12 · Can another agent build a Pane UI screen?

### 17 · Give the page a hierarchy

The first recipes described individual controls in detail but left the page hierarchy up to each author. Field Notes chose a serif, other examples used monospace or heavy headlines, and copying those recipes propagated the mismatch. The public [typography components](../content/docs/typography.mdx) now supply a native heading with independent visual size, five text roles and a vertical Stack with page insets and reading or app widths. The controls and content inherit the same font. Keep distinct palettes and illustration. Start retains its own launcher composition.

The full JavaScript scenario grew by 249 gzip bytes and the base stylesheet by 466. No budgets changed. The stylesheet has 76 gzip bytes left. Review duplication before extending it.

### 18 · Try the instructions without the checkout

A separate agent built [Coast Rail](../examples/shared/StationExample.tsx) from the agent guide and generated API manifest. The trial exposed missing defaults for page width and padding, and unclear field and list composition. Stack now handles the page width and inset. The manifest extracts `themeDefaults` from the built CSS, and the component descriptions explain nesting. The train timetable uses sample data and saves only selected train IDs locally. Test station changes, reload and focus after removing the last saved train.

The [standalone checks](../tests/starter/examples.spec.ts) change the font and heading weight on Theme. Every example except Start must render one native level-two PageHeader inside the gallery and respect those overrides. Test the guide snippets in a packed consumer as well as the site.

### 19 · Check first paint

Delaying the journal stylesheet by 900 ms revealed a browser-default 24px bold title before the 96px light heading appeared. The site now registers each example with a literal Next dynamic import so its CSS arrives in the initial response. Vite keeps its React lazy imports. With the delay repeated, the first visible heading was already light. Check each example title with scripting disabled. At 320px with doubled text, two portfolio captions also needed to wrap within their action.

### 20 · Audio output in hosted Firefox

The [Linux workflow for bba8c4f](https://github.com/ajmalhassan/pane-ui/actions/runs/48935385761) failed the two Firefox audio journeys. The preview stayed in preparation and the beat playhead stayed still. Both passed locally. A missing output device is a working hypothesis. The revised workflow provides a virtual PulseAudio output, and the examples return control if audio startup stalls. Keep the real playback checks. Confirm the fix in a hosted run.

### Local verification for decisions 17–20

All 583 unit tests and all 16 standalone example checks passed. The production browser run passed 457 checks across desktop Chromium, mobile Chromium emulation, Firefox and WebKit. The same three platform limitations applied to native touch simulation and forced colors. Automated accessibility scans covered every example at 320 and 1280 pixels. With text doubled at 320px, Coast Rail, Studio Nila, Field Notes and Counterform passed the heading and action reflow check in all four profiles.

Type checking, both lint commands, Next and Vite production builds, the clean package consumer and all eleven bundle checks passed locally.

### 21 · Motion belongs to the public component

Coast Rail used Pivot, which changed panels instantly. Field Notes styled filter buttons like tabs. Both passed checks that only inspected the final selection. Pivot now moves both panels, the selection line and the container height together over 420 ms. Field Notes uses the same primitive, keeping the search field in place. An interrupted return starts at the displayed position. An inactive view is inert immediately, even while its last frames are visible.

Check the geometry during the slide, including separation, reversal, keyboard selection and reduced motion. Preserve the static title and toolbar. Use filters without travel when changing data within a single view.

A frame check at 130 ms caught a 32px jump when reversing from the empty saved timetable. Resolve the outgoing panel’s width before measuring its height. The [browser tests](../tests/e2e/start-examples.spec.ts) pause and reverse at the same frame and compare both panel positions, the selection line and height. The motion adds 849 gzip bytes to the complete JavaScript scenario and 44 to core CSS after merging duplicate theme declarations. No budget changed.

### 22 · Use the same motion vocabulary across all 16 examples

What changes on screen determines what moves. Keep common controls steady and preserve focus across the change.

| Interaction                   | Library behavior                                                                                                                          | Examples reviewed                                                                                                     |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Switching folders or tabs     | Pivot carries both panels, the underline and the height on one timeline.                                                                  | Coast Rail, Field Notes, Inbox                                                                                        |
| Opening or replacing a region | ViewTransition uses Pivot’s slide for a new key. The leaving screen becomes inert immediately. Back retraces from the displayed position. | Field Notes reader, Inbox reader, Dashboard inspector, packing lists, Nearfield albums, shop receipt                  |
| Moving a known item           | Reflow compares stable item IDs across a React commit. It replaces the dashboard’s private animation code.                                | Dashboard tiles, Field Atlas cards, cart and catalog, departures, focus history, delivery chart marker, packing items |
| Showing a temporary surface   | Transition and Dialog retain the exiting surface and reverse the entrance path.                                                           | Studio Nila, smart home, Inbox, shop, Field Atlas, Nearfield                                                          |
| Updating a value              | Keep the page still. Use direct feedback for presses, lighting, progress and playback.                                                    | Smart home, Pocket Beats, Focus, Settings                                                                             |
| Launching an app              | Keep the layered tile sequence and reverse on Back.                                                                                       | Start                                                                                                                 |

The common theme supplies list and dialog heading styles, small state-change timing and board press feedback. Keep timers, playback and drafts outside a changing view. During a slide both trees exist, so IDs and refs must be distinct. Reflow watches parent commits and leaves removals immediate. Use a plain wrapper for movement when a child owns a transform.

The [frame tests](../tests/e2e/start-examples.spec.ts) compare two panels and viewport height at 130 ms with the first frame after reversal. They also cover indicator movement, a moving chart cursor, focus, reduced motion and text at 200%. Check keyboard and touch on physical hardware before release.

At 320px with doubled text, Firefox reported that the packing list’s text glyph overflowed its fixed remove button. IconButton now keeps the icon at 22px and its target at 48px. The example uses a vector cross and retains a distinct accessible name for each item.

The full minified JavaScript scenario grew by 1,182 gzip bytes over decision 21. The new pair alone measures 2,209 bytes compressed and shares the slide implementation with Pivot. There is no new runtime dependency. Added a 2,300-byte gzip limit for this import and raised the full limit from 40,960 to 42,496. The presence import grew by 18 bytes for the optional entrance, core CSS by 51 bytes and board CSS by 31 bytes. Increased each of those gzip limits by 50 bytes. See [all measured sizes](library-support.md#bundle-budgets).

### Local verification for decision 22

596 unit tests and 16 standalone example checks passed. The production browser matrix passed 500 checks on the final build, with three platform skips and one failure in the discovery wave timing test. The test paused at 160 ms before the prepared entrance called play. Freezing playback at that time through both preparation frames kept the four distinct transforms and common-camera assertions intact. The corrected test passed the failed case and three repeats on each of the four profiles. Native touch in Firefox and WebKit and forced colors in WebKit remain manual checks.

The production site and Vite starter built successfully. The clean React consumer rendered the packed library and typechecked the documented recipes and all shared examples. Type checks, lint, formatting and the revised bundle limits passed locally.

### 23 · A fresh agent builds a film festival guide

A fresh agent received a blank Vite project with React 19 and TypeScript, the npm tarball built from `08343ee`, and matching public docs, README, agent guide and API manifest. The brief asked for day browsing, film details, a saved schedule and clash resolution. The agent chose the components and visual design without prior conversation, implementation files or gallery source. This trial measures the checkout before release. The published alpha has a different API.

[Afterimage](../examples/shared/FestivalExample.tsx) built on the first attempt. The programme has 18 fictional screenings and six original SVG motifs. The agent used Theme, Stack, PageHeader, Pivot, BoardLink, ViewTransition and ListItem. It handled persistence, URL fragments, focus targets and scheduling rules in the app. We kept those responsibilities there. The gallery adaptation also supports server rendering and uses distinct control IDs across mounted panels.

| Observation                                                                                                                                                          | Public library decision                                                                                                                                                                                     |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A poster filled its whole grid cell. The next poster covered the time and bookmark.                                                                                  | Restrict full height to sequence slots. A standalone BoardLink or BoardButton can use an aspect ratio and grow for text. Clip the artwork. Document a sibling action in [Tiles](../content/docs/tiles.mdx). |
| Returning to the last screening at 320 × 650 clamped the scroll position from 924px to 16px during the reverse slide. The agent disabled motion on scrolled returns. | [ViewTransition](../packages/react/src/ViewTransition.tsx) calls `onSettled(viewKey)` when the destination reaches natural height. The app restores focus and scroll then. Keep both directions animated.   |
| A separate controlled Pivot probe selected an offscreen tab. At 200% text a badge overlapped its heading and a secondary action reduced a title to fragments.        | Reveal the selection within the strip without taking focus. Reserve space for badges, wrap list actions below the main action and size MessageBanner text in rem.                                           |

### Local verification for decision 23

Swapping the package under the frozen first attempt made both bookmarks clickable without an app-side height fix. The [gallery tests](../tests/e2e/start-examples.spec.ts) exercise keyboard opening, app Back, browser Back and Forward, clash resolution, reload and empty state recovery. At 320px with doubled text they check label bounds, the selected tab and action placement. A geometry check caught clipped poster labels that the automated accessibility scan missed.

All 599 unit tests and 17 Vite starter checks passed. The production run passed 516 checks with three platform skips and one WebKit timeout waiting for an injected test element. The revised badge check measures the dashboard's Tasks tile directly and passed three runs on each of the four profiles. The clean consumer compiled the documented recipes and shared examples. Type checking, lint, production builds and formatting of changed files passed. The repository-wide format check flagged seven untouched files.

The full import grew by 172 gzip bytes, core CSS by 6 and board CSS by 16. The [existing budgets](library-support.md#bundle-budgets) are unchanged. No dependency was added.

### 24 · Require an independent build for each release candidate

The first Afterimage build compiled while Save was obscured and Back could lose the user's place. For every release, give a fresh agent a new brief, the packed library and the public docs in a [blank consumer project](fresh-agent.md). Keep its first attempt and inspect the actual interaction. An agent may encounter a real library gap even when all the existing examples pass.

The review record belongs to one version, tarball and set of public guides. The package publish hook and release tag checks reject absent, stale and incomplete records. A maintainer evaluates the app and evidence. Decision 23 is the baseline experiment. The next release still needs its own review.

### 25 · A Next.js storefront from the public package

A fresh agent received an empty Next.js 15.5.24 App Router application with React 19, TypeScript, React Hook Form and Zod. It had the packed library from `d7ff269`, the matching public guides and declarations, and no conversation history. The brief asked for a grocery journey with a stock change at checkout. The agent chose [Plum Market](../examples/next/README.md), drew 16 products and an orchard in SVG, and built the catalogue, product routes, persistent cart, checkout and receipts. The first build ran in production without framework configuration in Pane.

| What surfaced                                                                                                                           | What changed                                                                                                                                                                                                                    |
| --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A violet accent overrode the class fill but kept its dark foreground. The cart link measured 2.32 to 1.                                 | Theme defaults use zero specificity. Installing only the new tarball in the frozen first attempt cleared contrast violations on all six scanned screens.                                                                        |
| A checkout probe with a form controller left focus on Submit after an invalid delivery choice.                                          | RadioGroup keeps its fieldset ref. Its new inputRef points to the enabled controlled selection or first enabled option. The example and docs cover required choices and server errors.                                          |
| The agent made a BackButton click a second link. Order rows performed a full reload.                                                    | ButtonLink and BackLink render single anchors. The optional router renderer also works on tile, board, app bar and list links. The test checks that the layout survives navigation.                                             |
| A production probe with 101 buttons registered 102 window pointerup listeners including the framework.                                  | Press tilt now subscribes during interaction and releases on cleanup. The same probe registered two including the framework. The unit test verifies zero idle registrations for 100 controls.                                   |
| Receipt headings overwhelmed totals. At 320px with doubled text the hero and long product names overflowed even after the package swap. | Compact List rows give totals tabular numerals. The app uses PageHeader, square artwork, the Theme font and a one-column layout when space is tight. The hero’s serif override and custom arrival animation were removed.       |
| The router focused the promotion after Back. Duplicate products appeared in multiple mounted aisle panels.                              | The app restores the saved product in the selected panel, preserves filters and scroll, and keys Transition by pathname. Pane handles Pivot reversal, reduced motion and cart Reflow. The application owns history and storage. |

### Local verification for decision 25

The [production suite](../tests/next/market.spec.ts) passed 24 checks across Chromium, Firefox and WebKit, including interrupted aisle motion, scrolled return, retry on network failure and duplicate submission prevention. Chromium scanned six states with axe and checked 320px layouts at 200% text. The server rendered a filtered catalogue and individual products with JavaScript disabled. Checkout needs JavaScript. The demo simulates stock and delivery. No payments are taken.

604 unit tests, 17 Vite checks and 517 site and library browser checks passed. The three existing skips cover native touch in Firefox and WebKit and forced colors in WebKit. Type checking, lint, package verification, production builds, both blank handoffs and bundle checks passed locally. The reusable [Next.js regression suite](../examples/next/README.md) runs in CI. A blank handoff can be prepared with `npm run release:prepare-agent -- next`. This development experiment does not sign off a release candidate.

The full import grew by 216 gzip bytes and core CSS by 90. Button alone dropped by 48 gzip bytes. The new link import has its own 1,120-byte gzip budget. To cover the additional exports, compact rows and theme selectors, the full minified limit increased from 121,000 to 121,500 bytes and CSS from 29,000 to 29,750 bytes. The CSS gzip cap increased from 6,450 to 6,600 bytes. The full JavaScript gzip limit stayed at 42,496. See [measurements](library-support.md#bundle-budgets). No library dependency was added.

### 26 · The tile has a job

The first grocery build could complete checkout, yet the most useful information lived behind links. Both stores implemented variations of a quantity control. Afterimage put the screening time, bookmark and conflict status below its poster. The previous acceptance checks let all three pass.

The [Windows Phone design guidance](https://learn.microsoft.com/en-us/archive/msdn-magazine/2012/january/windows-phone-design-your-windows-phone-apps-to-sell) emphasizes useful information at a glance and direct access. The [People Hub](https://blogs.windows.com/windowsexperience/2013/03/18/rediscovering-the-people-hub/) brings related updates together around a person. We applied that principle to a purchase and to a screening. Our [quality standard](quality-standard.md) now asks the reviewer to identify what each prominent tile tells you, what changes it and where it takes you.

| Application                                          | What to try                                                                                                                                                                                                                                  | Public primitives                                                                                                                                                    |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Plum Market](../examples/next/app/catalogue.tsx)    | Pin a loaf and reload. Add one from the shelf, open the basket and place a demo order. The newest pin leads back to the exact product. The latest receipt replaces the bakery feature. The cart remains reachable when the hub scrolls away. | TileBoard for fixed destinations, display Pivot for peer aisles, TileCollection for filtered results, BoardLink for routes                                           |
| [Counterform](../examples/shared/ShopExample.tsx)    | Add a lamp and a tray. The wide cart shows the lines and subtotal. Select the lamp illustration to check the material. Change its quantity without leaving the shelf.                                                                        | ContentTile places the detail button and QuantityStepper alongside one another. The same stepper sets a minimum of one in the dialog with a separate Remove command. |
| [Afterimage](../examples/shared/FestivalExample.tsx) | Save Sun Ferry. The Listening Room now shows the overlap on its poster. Save both and resolve the clash.                                                                                                                                     | ContentTile pairs the poster with an independent bookmark. A changed updateKey reveals the new status while the link retains focus.                                  |

**Motion and input.** The default collection follows source order. Change a quantity and only the count and live summary update. On product navigation the visible tiles leave through a shared perspective. A retained, inert layout bridges the router handoff. Back uses the same hinge and reverses the wave. The store owns the route, scroll position, persistence and focus when an entire cart row disappears. Pane owns the focusable buttons, motion and reduced-motion behavior. The [Next tests](../tests/next/market.spec.ts) compare the actual departure and return transforms. A geometry test caught a 5–8px Firefox shift when the cart gained a second line. The count and subtotal now have reserved space. A separate WebKit check led us to reserve the product wave for return navigation and verify the scroll position to the pixel.

**Cost.** Against decision 25 the full JavaScript export grew by 836 gzip bytes, core CSS by 387 and optional tile CSS by 593. The four-export collection scenario measures 5,998 gzip bytes without Floating UI. We set its cap to 6,200 and raised the full JS, core and tile CSS gzip caps to 43,520, 7,050 and 2,500 respectively. See the [measured imports and limits](library-support.md#bundle-budgets). No runtime dependency was added.

**Verification.** 609 unit tests, 33 Next.js checks and 17 Vite starter checks passed. The full production site matrix passed 517 checks with the same three platform skips as decision 25. After the festival changes we reran 28 targeted production checks, including all gallery sources, both accessibility widths, shopping, bookmarks and return navigation. All passed. Production builds, public package installation, TypeScript, library lint and bundle limits passed. This was a direct implementation pass. The next candidate still needs independent review.

### 27 · A hub should remember what you were doing

[Airwaves](../examples/shared/AirwavesExample.tsx) is a listening test for the public API. Play the wide tile, open a station, change one layer and favorite it. Return to the board. You should still hear the mix, see the active station and be able to pause in one press. The transport samples the actual audio. The waveform stops updating offscreen and under reduced motion. The four illustrations and synthesized audio live entirely in the example.

**Where the library helps.** [TileHub](../content/docs/tile-hub.mdx) makes a one-level launcher a controlled value. Give each face one job with either `detail` or `onClick`. The hub supplies the page hierarchy, tile geometry, focus handoff, shared perspective and inverse return. The host owns history, persistence, timer deadlines and sound. Use BoardLink for a real link and TileBoard for mixed destinations. Split pairs an illustration with its controls. Airwaves has no application stylesheet, custom type scale or navigation keyframes.

**What inspection changed.** The heading could collapse before the last tile left. Transition now has opt-in inert space retention. The browser test holds a tile mid-exit and compares board coordinates. Adding a badge shifted the heart off center. The glyph treatment gives the label and badge equal space at normal sizes. Board labels now use rem so a 14px caption actually reaches 28px at doubled root size. A wrapping poster label shades its own lines. On very narrow headers Back gets its own line.

**Cost.** Compared with decision 26, the full export added 655 gzip bytes, core CSS 138 and optional tile CSS 194. The independent TileHub import measures 7,226 gzip bytes with React external and no Floating UI. We budgeted 7,450 for it. The full, core CSS, tile CSS and motion gzip caps are now 44,100, 7,150, 2,750 and 2,900. The [measurements](library-support.md#bundle-budgets) include the changes to Transition. No new dependency.

**Verification.** The clean Vite consumer installed a tarball, typechecked and ran with just the four example source files and public stylesheets. 614 unit tests and all 18 starter checks passed. The final focused run passed 32 checks across desktop and mobile Chromium, Firefox and WebKit, including the interactive docs recipe. The wider runs included gallery accessibility, source parity, metadata, Start reflow and enlarged text. Two WebKit page loads timed out on separate runs. Both journeys passed on rerun. WebKit forced colors remains skipped. Real listening on a physical phone, assistive technology and the independent release review remain open.

### 28 · Draw each responsive board once

**Design rule.** Draw a board in small cells. A 1×1 tile holds a single action, a 2×2 square holds a station and a 4×2 wide tile gets space for a live signal. In Airwaves, four controls including their gutters occupy one square. Between 540px and 810px, two groups still fit side by side but the stations need wider faces. At 540px the groups stack and their stations can be square again.

**Public API.** [TileBoard and TileHub](../content/docs/tiles.mdx#responsive-tile-maps) accept optional `rowsAt` maps per group. Use the existing board container widths. Each group uses the smallest matching limit and keeps its last defined layout until another override applies. Changing the number of columns updates the shared cell size. Keep the IDs and item order fixed so focus, reading order and the animation wave survive the change. Validate every map during rendering. Only CSS chooses the visible layout. The docs slider lets a designer try this in a fixed window.

**Cost.** The [measured board import](library-support.md#bundle-budgets) grew by 197 gzip bytes and the optional stylesheet by 150. Their gzip limits are now 6,450 and 2,850. The collection check exposed unused board code bundled alongside BoardLink. Marking the forwardRef calls as pure brought the collection import from 6,010 to 4,073 gzip bytes, so its new limit is 4,250. The full JavaScript export stays within the original limit. No additional runtime dependency.

### 29 · Choose responsive maps by the task

Review all 18 gallery examples against one question. When the available width changes, which action needs more space, and what should stay in the same place?

- **Smart home** keeps a column per room at medium widths and stacks rooms with paired controls on narrow boards. At an 820px viewport the same 675px board fell from 1,010px to 247px tall. Arrow navigation follows the visible controls.
- **Delivery analytics** replaces duplicate metric selectors with three live tiles. The completed total leads the narrow map. The selected point stays put across resizes. Percentage totals use the full period's delivery counts, so a quiet day and a busy day carry the right weight.
- **Weekend planner** switches panoramic destinations to square covers as its panel shrinks. Packed counts stay on their trips. **Focus timer** gives the main session a wide face when room permits. The compact map gives all presets equal space. Both examples use the single-column reading layout below 16rem.
- **Keep positions stable** where a change would obscure meaning. Pocket Beats has one column per step, Daybook has user-defined spans, Nearfield uses square album covers and Start has a familiar arrangement. Filtered shelves keep automatic flow. The other examples use lists, forms, editorial layouts or controls without fixed tile positions.

The [layout guide](../content/docs/tiles.mdx#choosing-what-changes) links to the four examples. The gallery tests resize the same mounted boards and check focus, directional navigation, checked items and selected metrics. These changes use the public package without adding another breakpoint or resize listener.

### 30 · Make the board personal

**Try it.** In [Daybook](../examples/shared/DashboardExample.tsx), hold Tasks, drag it over Agenda and release. Undo once. Resize Tasks down to its check mark. Unpin it, undo during the turn and save. Reload the page. The compact face and order should survive. The [interactive guide](../content/docs/tile-editor.mdx) uses a denser board with six columns on desktop and four on a phone.

**The package owns the gesture.** `EditableTileBoard` takes one catalog and a controlled layout. A press can open the tile. A 450 ms hold selects it and lifts it above its neighbors. The corner buttons are separate controls for unpin and resize. A drag tests the original slots so a moving neighbor cannot keep swapping the target underneath a stationary finger. Only a drop changes history. F2, Alt and arrows, Delete and Escape cover keyboard editing. Keep explicit edit, move and pin buttons for single taps.

**Motion.** The slot uses Reflow for displacement and settling. The face handles lift. A nested Transition owns the pin turn, so Reflow skips its usual entrance on that slot. A departing tile becomes inert immediately and retains its space through the turn. Undo can reverse the same node from its painted position. Reduced motion removes the extra travel. Testing a continuous touch starting inside the artwork caught a handoff between the child and its button that had cancelled the drag.

**Ownership.** The application owns artwork, destinations, announcements and save policy. `useTileLayout` is optional. It validates snapshots after hydration, keeps up to 50 undo steps and writes only on request. Save and reset report storage failures. Keep the catalog stable and choose spans that fit every board width. Breakpoint changes never rewrite a user's saved sizes.

**Cost.** The [editor and hook](library-support.md#bundle-budgets) measure 9,929 gzip bytes including the board and motion primitives, with React external. Their new limit is 10,200. The full export grew by 3,218 gzip bytes and the optional tile stylesheet grew by 481, with new limits of 47,700 and 3,350. The read-only board and plain layout helpers kept their sizes. No dependency was added.

**Verification.** 624 unit tests, 18 Vite starter checks and 149 production gallery checks passed. The continuous touch check ran in emulated mobile Chromium and was skipped in the three desktop projects. Browser coverage includes cancelling a drag, reversing an unpin while in flight, focus and size across a width change, reduced motion, snapshot recovery and accessibility scans. The production build, clean tarball consumer, documentation recipes, typecheck, library lint and bundle budgets passed. Physical device timing and screen-reader feedback remain manual checks.

### 31 · Give visitors their own Start

**Try it.** Pin [Airwaves](../examples/shared/AirwavesExample.tsx) from its example page, then choose View Start. Hold its tile and drag it over Photos. Resize it with the corner arrow and choose Done. Reload and open the station. Use Edit tiles and Pin tiles to bring back a shortcut you removed. Reset Start restores the original eleven tiles and Undo reverses the reset.

**One arrangement.** [Start](../examples/shared/start/StartExample.tsx) uses the same public editor as Daybook. The first seven positions form Everyday, the rest form Build. Both use six small cells across, even when the groups stack. Small, square and wide tiles occupy 1×1, 2×2 and 4×2 cells. The initial arrangement keeps Music between its four shortcuts. All 17 other examples can be pinned.

**One gesture.** The editor keeps anchors at rest, so visitors can open a link in another tab. During editing the same anchors become selection buttons. The board retains pointer capture across sections. The original touch target still receives touch events after a section change detaches it, so the scroll guard stays on that target. A drop records one move. Start's two sections launch together and Back returns focus to the moved tile. Cancelling the pin picker returns focus to its opener. Choosing a tile reveals it instead.

**Save policy.** Start saves each completed edit in this browser. Example pages read the latest valid snapshot before pinning. Other tabs refresh the layout without remounting an open app. A changed snapshot clears stale undo history. An invalid snapshot leaves the current board intact. There is no account or cross-device sync.

**Cost.** Section layout, launch links and snapshot refresh bring the [editor and hook](library-support.md#bundle-budgets) to 10,352 gzip bytes and the full library to 47,587. Their limits are 10,600 and 48,000. The optional tile stylesheet measures 3,260 gzip bytes, within its existing limit. No dependency was added.

**Verification.** 625 unit tests, 18 Vite starter checks and 294 production browser checks passed across Start, the gallery and the project site. Both continuous-touch cases ran on emulated mobile Chromium and skipped the three desktop projects. With all 28 tiles pinned, the launcher fit 320px and 1200px widths and passed automated accessibility scans at both. The production build, clean package consumer, typecheck, library lint, formatting and bundle budgets passed. Physical touch and screen-reader checks remain open.

### 32 · Put Start controls where people use them

**Problem.** Visitors had to enter the editor to discover how to add a tile. Pinning several examples stretched the right side of the board and left half the desktop empty.

**Decision.** Give Start one continuous board. Keep Docs and GitHub in the header. Place Edit tiles, Pin tiles, Color and Pause under the board. Each featured example has its own pin action. Once editing begins, one bottom app bar holds the selection, movement controls, undo, reset and Done. The browser remembers the layout and accent color. The clock follows local time.

**Library contract.** `EditableTileBoard` can join adjacent sections. Both board components accept `fullWidth` sections. Start keeps the first seven and next four tiles together in one launch sequence, then fills additional rows across twelve cells on desktop or six on phones. Existing saved orders still work. `TileMotion` accepts React nodes for labels so artwork and type can move together.

**Cost.** The editor and hook measure 10,490 gzip bytes, the full library 47,709 and the optional tile stylesheet 3,311. All three fit the existing [bundle budgets](library-support.md#bundle-budgets).

**Verification.** 625 unit tests, 18 Vite starter checks and 306 production browser checks passed. Two touch cases ran on emulated mobile Chromium and skipped the three desktop projects. All 28 tiles fit at 320px and 1200px with no automated accessibility violations. The production build, clean package consumer, typecheck and library lint passed. Physical touch and screen-reader checks remain open.

### 33 · Test the alpha.2 archive with a new commuter app

The [independent review](agent-reviews/0.1.0-alpha.2/README.md) used a fresh React 19 consumer with the candidate tarball, public guides and API manifest. A commuter can choose a bike locker, recover when it becomes unavailable and replace a confirmed booking. The first build passed. The public board, dialog, theme and feedback components covered the interaction without private imports or selectors.

The keyboard journey passed in Chromium at 1280px and 320px, including doubled text at 320px. Nine automated accessibility scans found no violations. The dialog retraced its sampled entrance on Escape. The offline handoff lacks the hosted example index and source pages. Keep the MDX guides self-contained. See the [release record](agent-reviews/0.1.0-alpha.2.json) for the archive and guide hashes.

### Remaining release work

- Run the [manual device checks](library-support.md#manual-release-gates--not-yet-completed), including real screen readers, touch, keyboard and high contrast. Listen on mobile hardware and verify audio interruption and return from the background.
- Repeat the [fresh-agent review](fresh-agent.md) for every new candidate, including changes to the public guides.
