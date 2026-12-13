# Changelog

## [0.1.0-alpha.2] - 2026-12-13

### Added

- Build responsive launchers with `TileBoard`, `BoardButton`, `BoardLink` and `TileHub`. Named areas, `rowsAt` maps, joined groups, full-width rows, badges and spatial keyboard navigation share one tile sequence.
- Pin, reorder and resize tiles with `EditableTileBoard` and `useTileLayout`. Use touch, pointer or keyboard controls, undo edits and save or reload layouts. Custom editors can use `applyTileEdit`, `placeTiles` and `restoreTileLayout`.
- Compose pausable flip artwork with `TileMotion`, `TileMosaic` and `FlipArtwork`. Import `@pane-ui/react/tiles.css` after the base stylesheet for tile boards and artwork.
- Use `TileCollection`, `ContentTile` and `QuantityStepper` for product shelves with independent actions. Use `ButtonLink` and `BackLink` with native links or router adapters.
- Compose screens with `PageHeader`, `Stack`, `Split` and `Text`. Read component declarations and theme defaults from `@pane-ui/react/api.json`.
- Coordinate navigation and focus with `useTileNavigation`, switch screens with `ViewTransition` and animate layout changes with `Reflow`. Use `onSettled` to restore scroll after a slide.

### Changed

- `Pivot` slides panels and the selection indicator by default. Set `duration={0}` to switch instantly. Display headings and compact list rows are available.
- `Transition` and `TileSequence` support mount entrances and retained layout during exits. Dialogs retrace their entrance on close.
- Theme colors are easier to override. List actions wrap, banner text scales and `RadioGroup.inputRef` supports form controller focus.

### Fixed

- Back and Forward can reverse an unfinished launch. Group and individual tile turns retrace the same hinge and easing. Rapid view changes preserve panel positions, indicator geometry and viewport height.
- Dialogs opened after hydration retain their accessible name and description. Active tabs stay visible when the strip resizes.

### Performance

- Background documents settle pending transitions. Offscreen live tiles pause via `useTileActivity`. Press controls subscribe to global release events only while tracking a pointer.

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
