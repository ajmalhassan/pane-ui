# Changelog

## [0.1.0-alpha.4] - 2026-12-25

### Added

- Fit tiles to the available width and text size with `PhoneStart responsive`. Set `revealNew` to bring a new tile into view on return.
- Use `PhoneChange` with `announcement`, `focusRef` and `reveal` for feedback and recovery actions.
- Use separate browser and React Server entry points to keep client boundaries in Next.js and avoid directive warnings in Vite.

### Changed

- Frames with `renderStart` use smooth motion by default. Tap a visible tile during the return to open it immediately.

### Fixed

- Keep the outgoing detail visible through Back and Home when the underlying record changes.
- Restore the board scroll position in WebKit and focus the newly revealed tile after creating an item.

## [0.1.0-alpha.3] - 2026-12-22

### Added

- Build a phone interface with `@pane-ui/react/phone`. Coordinate tile departures, page headings and Back with `PhoneFrame`, `PhoneStart`, `PhonePage` and `PhonePart`. Use `PageStack` for nested screens and `PhonePivot` or `PhonePanorama` for swipeable sections.
- Use `LauncherSurface` from `@pane-ui/react/launcher` for pinned tiles, drag and drop, folders and the searchable app list. Import `@pane-ui/react/live` for live faces and `@pane-ui/react/icons` for glyphs.
- Set `speed` on `TileSequence` to scale turns and stagger together. Use `startWave` with an editable board to match the launcher's hold, pickup, reflow and drop timings. Zero speed settles immediately.

### Changed

- Load `@pane-ui/react/phone.css` after the base and tile styles when using phone components. Add `@pane-ui/react/launcher.css` for the launcher.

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
