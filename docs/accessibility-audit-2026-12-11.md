# Accessibility audit — 11 December 2026

## Result

Automated checks pass, but this is **not accessibility sign-off**. A focused text-override probe found visible clipping and overlap on the Start homepage; the follow-up below fixes those reproduced cases. Manual screen-reader, real browser zoom, and physical-device checks remain open.

Scope: local production build from `b8c3527`, Node 24.21.0, pinned Playwright browsers on macOS. No public site or third-party accounts were modified. The new test harness changes do not change rendered application code.

## Evidence

| Run                                         | Result                | Coverage                                                                                                                                                                      |
| ------------------------------------------- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Existing site suites plus `library.spec.ts` | 108 passed            | Start navigation, app focus return, docs/examples/phone journeys, selected axe scans and theme contrast                                                                       |
| Full `library.*.spec.ts` matrix             | 181 passed, 3 skipped | Keyboard interaction, dialogs, menus, selection, native form errors, hidden states, RTL, motion interruption, reduced motion, selected doubled-text layouts and forced colors |
| New `site-accessibility.spec.ts` matrix     | 64 passed             | Eight routes/states × 320/1440px × desktop Chromium, mobile Chromium, Firefox, WebKit                                                                                         |

The first two runs overlap in `library.spec.ts`; do not sum them as unique coverage. The three skips are native touch injection outside Chromium (Firefox/WebKit) and forced-colors emulation in WebKit.

The new scans cover `/`, all five `/?app=…` states, `/docs`, and `/docs/installation`. They check axe rules tagged WCAG 2 A/AA, 2.1 AA and 2.2 AA, horizontal document overflow, and focused headings after app entry. No axe violations were found in these states. These are settled-state scans with reduced motion enabled; existing navigation tests separately exercise motion enabled and runtime changes.

Mobile Chromium is emulation. Playwright WebKit is not a manual Safari/VoiceOver session. Automated DOM/focus checks do not establish spoken announcements or reading order in assistive technology.

## Finding: Start tile text clips under user text overrides

**Initial priority: high before stable release. Follow-up implemented locally.** Before the fix, at a 320px viewport in Chromium:

- Doubling the selected text elements' computed font sizes clips People, Components and Examples captions, plus the music title, Docs content and Lumia content. Some content overlaps captions.
- Applying line-height 1.5, letter-spacing 0.12em and word-spacing 0.16em alone clips the Components caption.
- Fixed square-unit grid rows, absolutely positioned labels, and tile `overflow: hidden` do not reserve additional space for enlarged or spaced text.

This is a diagnostic text-resize probe, not an actual 200% browser-zoom test or a complete WCAG determination. Root/page zoom and assistive-technology text scaling must be tested separately. A document-overflow check misses this because the tile clips its own content.

### Reproduce

Open `/` at 320px wide with reduced motion enabled, then run this in browser DevTools. Reload between the two modes. Inspect captions, music title, Docs content, and the Lumia tile visually.

```js
const mode = "text-200"; // Or "spacing"; reload before changing modes.
const nodes = document.querySelectorAll(
  'span[class*="tileLabel"], div[class*="track"] strong, div[class*="phoneText"], strong[class*="word"]',
);
for (const node of nodes) {
  if (mode === "text-200") {
    node.style.fontSize = `${parseFloat(getComputedStyle(node).fontSize) * 2}px`;
  } else {
    node.style.lineHeight = "1.5";
    node.style.letterSpacing = "0.12em";
    node.style.wordSpacing = "0.16em";
  }
}
```

### Reflow follow-up

Start captions and content now participate in intrinsic sizing. Grid tracks retain the original square unit as their minimum, then expand when content needs more height. Labels wrap, artwork remains cropped independently, and the mail glyph remains centered at normal sizes. The decorative Components motif is smaller below 361px to leave room for a wrapped caption without changing the normal tile proportions.

`start-reflow.spec.ts` checks normal proportions at 320, 390, 768 and 1440px, plus text doubled to 200%, expanded spacing, and both combined at 320, 768 and 1440px. Assertions cover text bounds, caption/content overlap, document overflow, medium/wide tile geometry, and normal Examples icon centering. The tests run in Chromium, mobile Chromium, Firefox and WebKit. Actual browser zoom and assistive-technology checks remain pending.

## Repeatable automated checks

Build first. To run against a local production server:

```sh
npm run build
npm run start -- --hostname 127.0.0.1 --port 3101
# In a second terminal:
ARTIFACT_BASE_URL=http://127.0.0.1:3101 LIBRARY_CROSS_BROWSER=1 npm run test:a11y
```

`test:a11y` now targets the component library and public project site. `test:a11y:legacy` preserves the old portfolio audit. CI also runs the new public-state scan across its configured browsers. Neither command automates the manual checklist below.

## Manual checklist — all pending

Record browser/OS/device/assistive-technology versions, exact journey, expected and observed result, and evidence for each check. Do not mark a row passed from axe output.

| Check                             | Journey and acceptance criteria                                                                                                                                          |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| VoiceOver + Safari/macOS          | Navigate Start by links, activate Music, then Back. Names are meaningful; app heading and return tile receive focus; hidden app content is not read.                     |
| VoiceOver + Safari/macOS          | In Settings, submit invalid values and correct them. Labels, descriptions, errors, checked states and save feedback are understandable and not repeated unexpectedly.    |
| VoiceOver + Safari/macOS          | Open and close a dialog and menu in the component workshop. Reading/focus remains in the active modal; Escape dismisses where allowed; focus returns predictably.        |
| NVDA + Firefox and Chrome/Windows | Repeat navigation, form and overlay journeys using browse/focus modes. Verify announcements, disabled controls and reading order.                                        |
| Actual browser zoom               | At 200% and 400%, inspect Start, docs, forms and overlays. Text stays readable, controls reachable, focus visible; no loss of content or unnecessary two-axis scrolling. |
| Windows high contrast             | Check tile destinations, selection states, disabled controls, borders and keyboard focus in real system themes.                                                          |
| iOS Safari / Android Chrome       | Test Panorama swipe versus vertical scrolling, rotation, touch cancellation, keyboard appearance, overlay positioning and scroll locking.                                |
| Text and direction                | Test OS text scaling, long translated labels and mixed RTL/LTR content, including dense tiles and overlays.                                                              |

Physical Lumia comparison is useful for motion fidelity, but is separate from accessibility testing of supported modern browsers.
