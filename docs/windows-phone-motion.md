# Windows Phone motion

Use the shared [motion modules and screen roles](cross-sdk.md#motion) to connect Start, list pages and detail views. The [React](../packages/react/README.md) and [React Native](../packages/react-native/README.md) examples show each renderer's props.

## Start and All Apps

Use `StartPager` for the two adjacent pages. Keep the pages mounted to preserve their scroll positions. Gate live updates with the selected page. The [shared timing](../packages/react/src/startMotion.ts) gives an external selection 750 ms and a released swipe 350 ms to settle. Test a slow drag, a reversal and a flick in both directions. A vertical scroll should keep the page selected. Use `PhonePivot` for sections inside an app.

## Start tile wave

Use `mode="start"` with `TileHub`. For a standalone `TileBoard`, supply `launchTile` and start navigation at `onExited`. The [wave](../packages/react/src/startWave.ts) uses the visible viewport and tile positions. By default each tile turns through −50° over 216 ms and fades through the turn. The selected tile starts 87 ms after the last neighbor begins. It retains a faint face until the handoff. Each tile returns over 300 ms. A visible returning tile accepts a new tap immediately. The frame restores focus to the most recently opened tile when the board settles.

With `renderStart`, omit `version` and `preset` for a smooth launch. A marked heading leads the content by at least 64 ms. Its travel is 18% of the narrower of the heading region and viewport. Back moves the detail down slightly as it fades over 130 ms. Use the explicit 8.1 profile for the 128 ms reference departure and 150 ms hold, or 8.0 for the earlier hinge. The smooth defaults are an adaptation for current displays.

Check a rapid sequence with real input. Open one tile, press Back and tap a second visible tile while others are still moving. One tap should open it. Repeat with Home and reduced motion. Compare movement between consecutive frames as well as frame intervals. An automated click that waits for the target to stop moving cannot exercise this case.

Try a tile near the top, then a pinned tile below the fold. Watch the last visible tile, the first heading pixels and the final title position. Return during the entrance and again after it settles. Check the selected tile, scroll and focus on return.

## Rearranging Start

Hold a tile for 550 ms and drag across neighboring tiles. Pause at the viewport edge to scroll. Check the preview with mixed tile sizes and folders. Release once to commit. Repeat with Back and pointer cancellation and verify the original layout survives a reload. Check the same moves with the edit controls and reduced motion.

## Live tiles

Keep a stable identity for each tile. Choose a shared [live track](../packages/react/src/liveTracks.ts) and provide a readable static face. Check both faces at the midpoint of a turn. Switch pages during playback, pause the app and resume it. Check that the visible content is current and that a hidden face cannot take focus.

## Comparing motion

Use [Nobel Tech’s Lumia 625 recording](https://www.youtube.com/watch?v=no8WVvu5db4&t=16s) for the Phone launch and [MetroWeb](https://github.com/ImperialBebek/metroweb/tree/8bb64d52c5d614a11ab25d5071c25181a7345d96) as a separate software reference. Match the viewport and starting scroll. Align recordings at the input or first visible change, play at quarter speed and compare individual frames. Measure elapsed time on the original recordings. Repeat at normal speed on the target device and verify reduced motion separately.
