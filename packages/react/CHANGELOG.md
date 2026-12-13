# Changelog

## Unreleased

- Tile navigation responds to Back and Forward during a turn. Group and individual sequences retrace their hinges and easing. Hidden documents settle pending transitions.
- Pivot and ViewTransition keep the outgoing panel in motion across rapid selections. The selection line and viewport height continue from their displayed positions.

- TileBoard and EditableTileBoard support full-width rows after adjacent groups. EditableTileBoard also supports joined sections with a uniform gutter. TileMotion accepts responsive labels with JSX.

- Editable launchers support native links, multiple sections in one navigation sequence and refreshing a saved arrangement with useTileLayout().reload().

- Added EditableTileBoard for hold, drag previews, keyboard reorder and reversible pinning. The optional useTileLayout hook provides undo and explicit device snapshots.

- Added optional `rowsAt` maps to TileBoard and TileHub groups. Resize individual tiles at the same container widths as `stackAt` while preserving focus and reading order.

- Added TileHub for controlled detail screens, reversible navigation and focus return. Added Split, PageHeader back and headingRef, joined boards and poster and glyph treatments.
- Transition can retain inert space during a sibling exit. useTileNavigation supports initial detail, entrance on mount and revealing offscreen focus targets.

- Added TileCollection, ContentTile and QuantityStepper for flowing shelves with separate destinations and commands. Import the board stylesheet for the tile layout.
- Added board context, keyed body updates, optional single-column reflow and display-style Pivot headings. TileSequence supports initial entrance and preserving layout through a route change.

- Added ButtonLink and BackLink, optional router renderers for destination controls, compact List rows and RadioGroup.inputRef for form controllers.
- Made named theme defaults easy to override with one class. Press handling now subscribes to global release events only while tracking a pointer.

- Added `ViewTransition.onSettled(viewKey)` for scroll and focus restoration after a screen change.
- Horizontal Pivot lists reveal the current tab on selection and resize. Standalone board controls size to content and aspect ratio. Badges reserve space above tile content.
- List actions can move to a second line and MessageBanner text scales with the root font size.

- Added `ViewTransition` for replacing screens and `Reflow` for moving items within a layout. Both support reduced motion.
- Added `Transition.appear` for initially visible overlays. Dialogs retrace their entrance on close. List actions accept a ref for focus restoration.
- Aligned list and dialog headings with the theme display type. Board tiles respond to presses and `--wp-state-duration` supports reduced motion for small state changes.

- Pivot now slides between committed selections by default, with a moving indicator, reversible travel and reduced motion support. Set `duration={0}` for instant changes.

- Added `PageHeader`, `Stack` and `Text` with responsive headings, page widths, spacing and text variants in the base stylesheet.
- Added theme tokens for page insets, gaps, display weight and letter spacing. The API manifest exposes the base CSS values in `themeDefaults`.
- Added independent group sizes and responsive stacking, optional spatial navigation and badges. Added `useSpatialNavigation` for custom groups.
- Added `applyTileEdit`, `placeTiles` and `restoreTileLayout` for controlled tile editing.
- Added `useTileActivity` and offscreen pausing for LiveTile and TileMotion. LiveTile supports content sizing for short advisories.
- Added a generated `@pane-ui/react/api.json` export describing components, functions and types.

- Added `TileBoard`, `BoardLink` and `BoardButton` for responsive, named layouts in a shared tile sequence.
- Added `FlipArtwork`, `TileMosaic`, `TileMotion` and the optional `@pane-ui/react/tiles.css` stylesheet.
- Added `useTileNavigation` for reversible board and detail transitions with focus restoration.
- Added optional `area` on sequence items and an `overlay` slot on TileSequence.
- Fixed stale dialog name and description references when a closed server-rendered dialog opens after hydration.

## 0.1.0-alpha.1 — 2026-09-23

- Prepare layered `TileSequence` surfaces before entrance playback to prevent choppy tile returns.
- Batch tile measurements before starting animations to avoid repeated layout work.
- Preserve immediate reversals, reduced-motion behavior, and existing animation duration defaults.

## 0.1.0-alpha.0

First public alpha release.

- Theme tokens, live and reveal tiles, and shared-perspective tile sequences.
- Interruptible transitions with reverse-path navigation and reduced-motion support.
- Navigation, commands, form controls, feedback, dialogs, menus, and lists.
- TypeScript declarations, explicit CSS exports, and React Server Component boundaries.
- React 19 peer dependencies; no Next.js or Tailwind runtime requirement.

APIs may change during alpha. Automated coverage does not replace the pending manual assistive-technology and physical-device checks documented in `docs/library-support.md` in the repository.
