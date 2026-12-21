# Pane Home for Android

Pane Home is a development APK for Android 10 and newer. The [native entry](../expo/Home.tsx) opens the same [launcher screen](../expo/Launcher.tsx) used by the Expo example. The React Native SDK renders Start, All Apps, live tiles, page transitions and local apps. A [Kotlin Expo module](../expo/modules/pane-home/android/src/main/java/ui/pane/launcher/PaneHomeModule.kt) supplies Android services through a [typed adapter](../expo/HomeHost.ts). The installation contains a Hermes bundle and runs offline without a development server.

## Try it

Install the ARM64 development APK and open **Pane Home**. A fresh install selects up to nine launchable apps from the personal profile and adds Pane settings. The layout groups four small tiles beside Messaging when available, with larger tiles for the clock and calendar. Existing installs retain their saved pins. **Launcher settings → Use device layout** seeds Start again. **Save Start layout** saves one local snapshot of pins and Start options. **Restore saved layout** returns to it. Saving again replaces the snapshot.

- Swipe left or tap the circled arrow below the tiles for All Apps. Tap a letter heading to jump, or search and submit to open the first result. Hold an app to pin it or find it on Start. Search results also show a pin or checkmark. The three dots open app actions. Edit a label, hide or restore an app, open Android App info, or use a shortcut supplied by that app when Android grants shortcut access. Hidden apps remain installed and can be restored in All Apps.
- Hold a tile and drag. Pause near the edge to scroll. Release to save. The two corner buttons resize or unpin. **Options → New folder** groups pinned apps. Open a folder to launch a member or edit its name and membership. **Ungroup** restores individual pins. Use **Undo** at the bottom of Start for the most recent pin edit.
- **Launcher settings** stays reachable at the bottom of Start. Choose the accent, light or dark appearance, four or six columns, artwork, labels and motion. **Original app icons** restores installed icons on Start for recognized personal apps. All Apps and unmatched tiles use the installed artwork. Other profiles keep their Android badges.
- **Choose Home app** opens Android's role chooser. Setting a default is optional. **Change default launcher** opens system Home settings to reverse that choice. Back from an app returns to the previous pane. Home dismisses overlays, clears search and restores the top of Start.
- **Show sample apps**, **Restore sample layout** and **Classic layout** expose the local showcase. Sample Phone and Messaging never place calls or send messages. Alarms run only while the sample is active. Sample Camera saves local scenes. Weather uses bundled reports for eight cities. Pin it from All Apps, open Places, then choose a city to update the tile. Installed activities open their real Android apps.

The native app stores its state in AsyncStorage. Clearing app storage removes layout snapshots and sample records. The WebView prototype's layout and sample records are not imported.

## Build from the repository root

Use Node 24, a recent JDK with keytool (tested with Android Studio's runtime), the Android SDK and accepted SDK licenses. Set ANDROID_HOME, JAVA_HOME and PATH so Gradle, Java and adb are available. The Expo 58 build used platform and build tools 37, NDK 27.1.12297006 and CMake 3.22.1. PANE_BUILD_TOOLS can select a different installed apksigner version.

```sh
npm ci
npm ci --prefix packages/react-native
npm run build:mobile
npm ci --prefix examples/expo
npm run build:android
```

The build packs the local SDK, installs that package in the Expo app, runs Android prebuild with PANE_HOME=1 and builds an optimized release variant. It reuses the generated examples/expo/android directory. Keep native changes in the Expo config and local module. For a different emulator ABI, use e.g. `PANE_ABIS=x86_64 npm run build:android`.

The APK and local test key are in `quality-results/launcher/`. The key uses a public development password. Keep it for local upgrades and never use it for distribution. The browser preview has a separate build, `npm run build:launcher`.

## What crosses the boundary

- [LauncherApps](https://developer.android.com/reference/android/content/pm/LauncherApps) provides profile-scoped launcher activities and package callbacks. IDs combine the user serial and component. Android checks the selected ID against an in-memory map. Only IDs in the latest catalog can be launched.
- The host requests neither network access nor unrestricted package visibility. It prepares icons in private cache storage off the UI thread. The SDK receives file URIs. Once the external activity covers the launcher, the SDK restores the current pane without an entrance animation. Recents can reveal that pane before the launch promise settles on foreground return. Home resets to Start and invalidates a late return. Back keeps the launching pane. Package callbacks refresh the catalog without rescanning on every Back.
- [RoleManager](https://developer.android.com/reference/android/app/role/RoleManager) supplies the optional Home role request. No build or test command accepts that prompt.
- A hidden profile keeps its saved positions. A removal callback forgets pins for that profile and package. An uninstall missed while the process was stopped can leave a hidden pin until the app returns or the layout is reset.

## Verification

```sh
node scripts/test-launcher.mjs emulator-5562
node scripts/profile-launcher.mjs emulator-5562
```

Use an isolated, unlocked, English Android emulator with no prior Pane data. Replace the example serial with its actual serial. The first script checks for Hermes, React Native, an Android bundle and the absence of an HTML entry or WebView in the active hierarchy. It installs the APK, opens the installed Clock app, pins Android Settings, restarts Pane, opens Settings and returns, sends Home directly to Pane and compares the resolved Home activity. It checks the visible All Apps rows and header against the same screen regions after Back, then leaves a pinned Settings tile. The second reads recent Android window frame statistics and the counters since the last reset. On hardware, exercise Start, All Apps, a launch and Back, then supply that device's adb serial to the profiler. It records the sample count, deadline coverage and frame durations under `quality-results/launcher/`. Window frame completion does not establish display presentation timing. Use a system trace for diagnosis.

For the Recents check, use a disposable emulator with Pane Home selected as Home. Open the installed Clock from a tile, open Android Recents and tap outside the card. Watch the first visible launcher frame at normal speed and frame by frame. The tiles should already be drawn as Recents clears. Repeat from All Apps. Home should settle on Start, while Back from Clock should preserve All Apps. Test with motion enabled. The mocked host tests cover event ordering, and a screen recording checks what Android actually shows.

Before release, verify real-device pacing, profile unlock, rotation, large text, Home selection, system process recreation and recovery from an unavailable package. This development build has no store signing or publishing step.
