# Windows Phone motion

Use the shared [motion modules and screen roles](cross-sdk.md#motion) to connect Start, list pages and detail views. The [React](../packages/react/README.md) and [React Native](../packages/react-native/README.md) examples show each renderer's props.

## Start and All Apps

Use `StartPager` for the two adjacent pages. Keep the pages mounted to preserve their scroll positions. Gate live updates with the selected page. The [shared timing](../packages/react/src/startMotion.ts) gives an external selection 750 ms and a released swipe 350 ms to settle. Test a slow drag, a reversal and a flick in both directions. A vertical scroll should keep the page selected. Use `PhonePivot` for sections inside an app.

## Start tile wave

Use `mode="start"` with `TileHub`. For a standalone `TileBoard`, supply `launchTile` and start navigation at `onExited`. The [wave](../packages/react/src/startWave.ts) uses the visible viewport and tile positions. The departing tiles turn through −50° over 128 ms each. The selected tile holds while the wave runs. Tiles return over 300 ms each.

Try a tile near the top, then a pinned tile below the fold. Watch the last visible tile, the first heading pixels and the final title position. Return during the entrance and again after it settles. Check the selected tile, scroll and focus on return.

## Rearranging Start

Hold a tile for 550 ms and drag across neighboring tiles. Pause at the viewport edge to scroll. Check the preview with mixed tile sizes and folders. Release once to commit. Repeat with Back and pointer cancellation and verify the original layout survives a reload. Check the same moves with the edit controls and reduced motion.

## Live tiles

Keep a stable identity for each tile. Choose a shared [live track](../packages/react/src/liveTracks.ts) and provide a readable static face. Check both faces at the midpoint of a turn. Switch pages during playback, pause the app and resume it. Check that the visible content is current and that a hidden face cannot take focus.

## Comparing motion

Use [Nobel Tech’s Lumia 625 recording](https://www.youtube.com/watch?v=no8WVvu5db4&t=16s) for the Phone launch and [MetroWeb](https://github.com/ImperialBebek/metroweb/tree/8bb64d52c5d614a11ab25d5071c25181a7345d96) as a separate software reference. Match the viewport and starting scroll. Align recordings at the input or first visible change, play at quarter speed and compare individual frames. Measure elapsed time on the original recordings. Repeat at normal speed on the target device and verify reduced motion separately.
