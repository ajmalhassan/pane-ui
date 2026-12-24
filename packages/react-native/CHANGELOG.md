# Changelog

## [0.1.0-alpha.1] - 2026-12-25

### Added

- Fit tiles to the available width and text size with `PhoneStart responsive`. Set `revealNew` to bring a new tile into view on return.
- Use `PhoneChange` with `announcement`, `focusRef` and `reveal` for feedback and recovery actions.
- Use `RadioGroup` for single selection with controlled or local state, disabled choices and validation feedback.

### Changed

- Frames with `renderStart` use smooth motion by default. Tap a visible tile during the return to open it immediately.

### Fixed

- Keep the outgoing detail visible through Back and Home when the underlying record changes.
- Align the returning tile wave with the updated scroll position when a new tile comes into view.

## [0.1.0-alpha.0] - 2026-12-22

### Added

- Build Android and iOS screens with themed typography, controls, live tiles, editable boards and swipeable sections.
- Use `PhoneFrame`, `PhoneStart`, `PhonePage` and `PhonePart` for tile launches, headings, nested navigation and Back. Use `ListDetail` and `Gallery` for list and photo transitions.
- Import `LauncherSurface` and layout helpers from `@pane-ui/react-native/launcher`, animated tile faces from `@pane-ui/react-native/live` and glyph paths from `@pane-ui/react-native/icons`.
