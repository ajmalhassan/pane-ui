# Pane UI Start for Expo

This standalone app consumes the mobile package through its public entry point. It opens on the Pane UI launcher. The tile layout and accent are saved locally. No account is required.

Swipe left on Start or tap **all apps →** below the tiles. Search for Photos, open it and return to the filtered list. Swipe right to get back to Start. The list uses the local example catalog.

Open **All apps → Launcher** or **Examples → Launcher** for the phone shell. Open **settings → Classic layout** to try the complete 19-tile arrangement. The example saves pins and sample records separately from the main showcase. The [Android Home build](../android-launcher/README.md) opens this same screen directly, with installed apps and system Back and Home. The default Expo Go and iOS builds keep the local sample catalog.

In Launcher, search All Apps for **shopping list** and pin it. Add two items, check one off and go back to see the remaining count on the tile. The [implementation walkthrough](../../docs/cross-sdk.md#adding-a-launcher-app) covers both SDKs.

## Run from the repository root

Use Node 24 and an Expo Go client compatible with SDK 58.

```sh
npm ci --prefix packages/react-native
npm run build:mobile
npm ci --prefix examples/expo
npm --prefix examples/expo start
```

Press `i` for the iOS simulator or `a` for the Android emulator. A physical phone can scan the QR code on the same network. See the [Expo CLI guide](https://docs.expo.dev/more/expo-cli/).

- Open **Photos → Camera Roll → Kick-off**. Swipe left to see Wedding or use Next photo. Choose **Back to grid → Back to albums** or use Android Back. Swipe left across the album covers to reach Favorites and All, or tap their headings. The [Photos sample](PhotosHub.tsx) uses local images and illustrative command icons. It has no access to the device photo library.
- Open Music. Watch the heading turn into place just before the first row appears. Use the circular arrow to go back.
- Select Pause to stop tile flips, or Color to change the palette. Reduced motion on the device takes priority.
- Long-press a tile or choose Edit tiles. Select a tile, resize, unpin or use Earlier and Later. Undo, Reset and Done live in the same dock. The mobile editor uses commands for reordering. At large text sizes Start uses full-width rows and disables resizing.
- Pin a featured example or open examples → My day for the original task dashboard. Some destinations open the web docs, examples or video in the system browser.

The install step stages the existing [Start reference images and attribution](../../public/images/start/README.md) locally for Metro. Third-party artwork is excluded from the MIT license and from the library tarball. The SVGs in Artwork.tsx are native adaptations of the [web example](../shared/start).

### Android emulator connection

For normal development use the default Expo start command above. During local-only testing on macOS, the emulator failed to load the project even though Metro was running. Android port forwarding contacted IPv6 localhost while Metro listened on IPv4. A temporary IPv6-to-IPv4 loopback forward on the same Metro port allowed Expo Go to load. This is a development environment issue. The package needs no proxy or networking permission. On this emulator Expo Go also reused an earlier bundle in production mode. For interaction checks, start the development server without `--no-dev` and check that a visible change reaches the emulator before recording.

## Verify the package

After both installs, run `npm run test:mobile` from the root. The command packs the library into `quality-results/mobile`, installs the archive without saving dependency changes, checks consumer types, runs the iOS and Android Jest suites and exports both production bundles into `examples/expo/dist`.

The local dependency is installed as a copy to keep a single React runtime. After editing library code, rerun `npm run test:mobile` and restart Metro to pick up the new copy. App edits use normal Fast Refresh.

See the [component API](../../packages/react-native/README.md) and [cross-platform checks](../../docs/cross-sdk.md#verification).

## More journeys

- Pin **weather** from All Apps. Swipe through Now, Forecast and Places. Add a city and watch the Start tile update. Weather runs offline with eight sample cities. See [the cross-SDK guide](../../docs/cross-sdk.md#weather-swipeable-sections-and-async-data) for the refresh and retry flow.
- Open the **people** tile, tap **Chris Lee** and choose **Back to contacts** or use Android Back. Try scrolling down to **Ella Chen**, opening her profile and returning to the same place. The [People hub](PeopleHub.tsx) and [Messaging](Messaging.tsx) inherit motion from the package’s ListDetail component. The contacts and portraits are fictional. The adjacent headings, service labels and command icons are illustrative. The example never reads contacts or starts communication.

- Open **Examples → Airwaves**, choose **cedar rain**, tap Save and Play, then go Back. Check the heart and count. The four station loops are generated on installation. Sound starts only on request. Playback stops on leaving a station or backgrounding the example. Saved stations persist locally.
- Open **Examples → Phone SDK**. Type a reminder, change the accent in Phone colors and press Back. Confirm that the draft returns. Try the date and time wheels, cancel a date change and open the reminder. These are local examples.
- Open **Examples → Phone 8.1**. Drag history slowly to the left, reverse before releasing, then flick left to switch to speed dial. Tap history to compare the timed transition. Try the keypad and add a fictional contact. Calling adds a local history entry. No calls leave the demo. See the [motion guide](../../docs/windows-phone-motion.md).
- Open **Examples → Messaging → Windows Phone**. The sender stays visible briefly after the preview fades. Watch for the bubble before the title. Use **Back to threads** or Android Back, then go Back again to reach Start. The [Messaging sample](Messaging.tsx) uses a local, read-only thread. Its toolbar and URLs are illustrations. It never reads or sends SMS.
- **Pin tiles** adds any of these apps directly to Start. Undo and Redo work across edits during this session. Only the resulting layout and accent persist.

[Airwaves](Airwaves.tsx) and [Start](App.tsx) both import TileHub from the installed package. The [Phone example](Phone81.tsx) uses the opt-in phone variant of Pivot.

Watch the first arrival before swiping. In Phone, **history** turns into place ahead of the call list. In Airwaves, **cedar rain** drops into the player from above and exits downward on Back. Repeat with reduced motion enabled to check the immediate handoff.
