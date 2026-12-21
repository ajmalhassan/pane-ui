---
name: pane-launcher-screen
description: Add or refine Pane Home, Start, All Apps or a launcher app flow in the web launcher and Expo. Use for pinning, search, tile editing, local records, screen navigation, Back and Home, Android app launches, shortcuts or Recents.
---

# Build a launcher flow

Start with a concrete journey such as Start → Calendar → day → new event → save → Back. Write down the pane, scroll, selection, draft, and focus expected after each exit. Reproduce at `/phone/launcher` and Expo's Launcher. Use the Android host for system task switching.

1. For a new app, follow [Adding a launcher app](../../../docs/cross-sdk.md#adding-a-launcher-app) for registration, both screen files, the editor and live artwork. Trace the route in the [shared model](../../../examples/shared/launcher/model.ts), [web frame](../../../examples/shared/launcher/LauncherDemo.tsx) and [Expo frame](../../../examples/expo/Launcher.tsx). Put general behavior in the SDK. Keep demo IDs, copy, actions, persistence and route mappings in the examples. Treat stored IDs as persistent data.
2. For a new destination add its catalog entry, action and render path on both platforms. Choose pin defaults explicitly. Catalog size and Classic layout size are independent. Respect existing layouts and restored snapshots. Check All Apps, search, tile artwork, empty state and saved data. For Android services use [HomeHost](../../../examples/expo/HomeHost.ts) and a fake host in tests.
3. For pivots or async data follow [Weather](../../../docs/cross-sdk.md#weather-swipeable-sections-and-async-data). Register every shared feature file in Expo’s asset script. Check title placement, unequal panel heights, focus after removal and interruption on Home. See [Calendar and Recents](../../../docs/cross-sdk.md#worked-examples) for date selection and Android resume. Use screen slots for fixed commands and input. Check the keyboard open, long text, short screens, safe areas and scroll to the last item. Keep the Start footer compact and the alphabet reachable.
4. Test both directions. Dismiss overlays before leaving their owner. Try Home with a search or edit active, then reopen. For an external app verify Back, Recents dismissal, rejection and late completion. A second tap during handoff must never launch twice.
5. For editable records, rename a completed item and verify its ID, position and checked state after restart. Check that other apps’ records survive. Inspect the tile front with motion off and the reverse with motion on. Try long names on a six-column board.
6. Compare rendered layouts at a narrow width with enlarged text. Inspect glyph size, checkbox placement and the visible keyboard. A passing accessibility tree can still describe a clipped control.
7. Add focused assertions in [web tests](../../../tests/e2e/launcher.spec.ts) and [Expo tests](../../../examples/expo/library.test.tsx). Exercise Next.js, the offline HTML and Expo separately. Refresh built consumers and run the [verification steps](../../../docs/cross-sdk.md#verification). Identify which flows used a fake host, emulator or physical device.
