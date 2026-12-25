# Reading for React Native

Open fiction, add a page and return to the tiles. The tile updates to 33. Open history and check that its count is still 14. Counts reset when the app restarts.

Use Node 24 and an Expo Go client for SDK 58. This directory has its own lockfile and installs `@pane-ui/react-native@0.1.0-alpha.1` from npm with React 19.3.0 and React Native 0.88.2. These match the native SDK peer ranges of `^19.3.0` and `^0.88.2`.

From this directory run

```sh
npm ci
npm start
```

Scan the QR code with Expo Go on the same network. For an Android emulator press **a** or for the iOS simulator on macOS press **i**.

Edit [App.tsx](App.tsx). `TileHub` handles the tile wave and heading. The parent owns the counts and selected shelf. `SafeAreaView` keeps content clear of system controls. Try the on-screen Back button on either platform. Android system Back also closes the detail and passes through to the host at the board.

Run `npm run typecheck` and `npm run build` to check types and export Android and iOS JavaScript bundles. These bundles still require a native host.

[Native SDK guide](../../packages/react-native) · [Same example in React](../web)
