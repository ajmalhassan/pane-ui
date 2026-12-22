# Building across the Pane SDKs

Start with a journey that can be exercised on both platforms. For example, open Calendar from a tile, choose a date, save an event, go Back and reopen it. The event, selection and navigation behavior should agree. Each renderer handles its own keyboard, focus, scrolling and safe areas.

Use [AGENTS.md](../AGENTS.md) to choose a repo skill. For integration into an external app, use the [web consumer guide](../skills/pane-ui/SKILL.md) or [native package guide](../packages/react-native/README.md). The checkout can contain features ahead of the public alphas. Use `@pane-ui/react@alpha` for the web and `@pane-ui/react-native@alpha` for Android and iOS.

## Clean setup

Use Node 24 from [.nvmrc](../.nvmrc). Run commands at the repo root. There are separate dependency trees for the site, native SDK and Expo app. Use the matching lockfiles.

```sh
nvm use
npm ci
npm run build:library
npm ci --prefix packages/react-native
npm run build:mobile
npm ci --prefix examples/expo
node scripts/verify-mobile.mjs --install-only
```

For web only, stop after `build:library`. Run `npm run dev` and open `/phone/launcher`. The separate `/phone` recreation has its own data and routes. For native, run `npm --prefix examples/expo start` and open Launcher from All apps. See [Expo setup](../examples/expo/README.md) for device options. The Android Home role and installed activity catalog require the [Android build](../examples/android-launcher/README.md).

### Refresh after an edit

| Change                                            | Refresh                                                                                                                                                              |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Web SDK TS, CSS or exports                        | `npm run build:library` in a second terminal. The site reads the built package. `predev` only builds at startup.                                                     |
| Portable source, mapped theme token or native SDK | `node scripts/verify-mobile.mjs --install-only` builds via prepack, installs a tarball into Expo and refreshes its assets. Rebuild web too for shared changes.       |
| Shared launcher example model only                | `node examples/expo/assets.mjs` refreshes Expo's copy. The web example reads the source directly.                                                                    |
| Android service or app config                     | `npm run build:android` refreshes the package, runs Expo prebuild and assembles the offline APK. Run separately from mobile verification because both write to Expo. |

If a change appears on only one platform, confirm the import, rebuild and inspect the installed consumer before resetting caches. `npm run build:mobile` alone leaves a previously installed tarball untouched.

## Source map

Paths below are relative to [React source](../packages/react/src) and [React Native source](../packages/react-native/src). Portable modules live in React source. The [generator](../packages/react-native/scripts/shared.mjs) copies selected modules into native source before TypeScript compiles them. Each package runs with its own React peer.

| Concern                    | Shared owner                                        | React web                               | React Native                                        |
| -------------------------- | --------------------------------------------------- | --------------------------------------- | --------------------------------------------------- |
| Theme                      | Mapped variables in `styles.css`                    | Scoped styles and CSS variables         | `Theme.tsx` reads generated tokens                  |
| Tile layout and edits      | `TileEditor.ts`, `launcherModel.ts`                 | `TileBoard.tsx`, `useStartDrag.ts`      | `Board.tsx`, `useStartDrag.ts`                      |
| Start, All Apps and search | `useLauncher.ts`, `startMotion.ts`                  | `LauncherSurface.tsx`, `StartPager.tsx` | Same file names, native scroll and gesture handling |
| Page stack and controls    | `phoneNavigation.ts`, `phoneKit.ts`                 | `PhoneStack.tsx`, `PhoneControls.tsx`   | Same file names, platform-specific views            |
| Page motion and Start wave | `phoneMotion.ts`, `detailMotion.ts`, `startWave.ts` | `PhonePage.tsx`, `startWaveWeb.ts`      | `PhonePage.tsx`, `StartWave.ts`                     |
| Icons and live artwork     | `glyphPaths.ts`, `iconNames.ts`, `liveTracks.ts`    | `/icons`, `/live`                       | `/icons`, `/live`                                   |

### Adding a shared rule

1. Find the closest module above. Keep its inputs portable. Put measurements, platform events and drawing in the renderers. Keep records, navigation destinations and app storage in the examples.
2. If introducing a portable module, add it to the generator. Check every local import in the resulting file, including imports from existing copied modules. Only selected relative `.js` paths are rewritten to `.generated.js`. The `*.generated.ts` pattern covers outputs in [.gitignore](../.gitignore) and [.prettierignore](../.prettierignore). Add the portable source path to [mobile CI](../.github/workflows/mobile.yml). A CSS variable reaches native only if the token reader maps it.
3. For public behavior, check the entry modules and the [web](../packages/react/package.json) and [native](../packages/react-native/package.json) export maps. Web phone primitives come from `@pane-ui/react/phone`. Native phone primitives come from `@pane-ui/react-native`. Both offer `/launcher`, `/icons` and `/live`. See the [standalone entry](../examples/shared/launcher/standalone.tsx) for the web stylesheet imports.
4. Test the shared decision independently of layout, then use public imports to exercise each renderer. Update the relevant package docs and [phone reference](../content/docs/phone.mdx) for public changes. Keep demo-only helpers out of public exports.

## Worked examples

### Adding a launcher app

Use Shopping list as a reference for a destination with editable records and a live tile. Follow the same item from All Apps to Start, into the editor and back.

| Step     | Where to look                                                                                                         | What to decide                                                                                                                                                                                                                                     |
| -------- | --------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Register | [model.ts](../examples/shared/launcher/model.ts)                                                                      | Add a stable ID, display label and existing glyph to `phoneApps`. Catalog membership, `starterPins` and `classicPins` are independent. Adding an app need not change the reference layout or a user's saved pins.                                  |
| Render   | [web Apps](../examples/shared/launcher/Apps.tsx) and [native LauncherApps](../examples/expo/LauncherApps.tsx)         | Define both screens. Register the web destination in `Apps` and the native destination in [Launcher](../examples/expo/Launcher.tsx) before the generic organizer fallback. Web receives navigation as a prop here. Native reads `useNavigation()`. |
| Store    | [web LauncherDemo](../examples/shared/launcher/LauncherDemo.tsx) and [native Launcher](../examples/expo/Launcher.tsx) | Keep unsaved input in the mounted screen. Use the launcher's shared rows for saved data. Scope by the `shopping/` prefix. Edit by stable ID even when two items have the same title.                                                               |
| Edit     | `editorFields` in the model, `Editor` in web Apps and native Launcher                                                 | Use `edit:notes` to create or `edit:` followed by the complete stored ID to update. Pass the row ID as `selectedId`. Register the noun and optional fields once. Check that rename preserves the original ID and flags.                            |
| Preview  | `renderArt` and `renderBack` in both frames                                                                           | Use the front for the count and next item. The reverse is optional. Small tiles and list rows use the glyph. Check the front after reload, with motion reduced and with live tiles paused.                                                         |

In both renderers an existing row opens with the same call.

```tsx
nav.navigate("edit:" + item.id, { selectedId: item.id });
```

- **Ordering and selection.** `saveRecord` normally puts a saved record first. Shopping keeps updates in place so checking a row cannot shift the next target. In this list `enabled` means still needed, so the checkbox reads `!item.enabled`. Web `Checkbox` comes from `@pane-ui/react` and accepts `onChange`. Native `Checkbox` comes from `@pane-ui/react-native` and passes a boolean to `onValueChange`.
- **Artwork.** `tilePreview` supplies the reverse only. Keep native `renderArt` callback dependencies current when it reads records. Decorative artwork is hidden from assistive technology. Offer the same information inside the app. With motion enabled, check a list with at least two remaining items to exercise the reverse. The first flip includes the tile's stagger delay.
- **Layout.** Use `PhoneScreen` with a scrollable body and the add form in `bottom`. Check the actual checkbox side, icon size and tap target in a short viewport with enlarged text. Test with the keyboard open. Inspect the six-column Start layout with a long item name on both tile faces.

For a focused check after [refreshing the consumers](#refresh-after-an-edit), run

```sh
npx vitest run tests/unit/Launcher.test.tsx
npx playwright test tests/e2e/launcher.spec.ts -g shopping
(cd examples/expo && npx jest --runInBand --preset jest-expo/android -t 'shopping list|Checkbox reports')
```

In the web launcher or Expo Launcher, search All Apps for **shopping** and pin the result. In the standalone Android host first enable **Launcher settings → Show sample apps**. Keep an existing pin and saved record when testing an upgrade. Check Back from an editor with an unfinished draft in the list, then Home from the editor. Reopen after restarting the app and confirm only saved values survived.

### Weather, swipeable sections and async data

Use [Weather on web](../examples/shared/launcher/WeatherApp.tsx) and [Weather in Expo](../examples/expo/WeatherApp.tsx) for an app with unequal panel heights, saved places and a refresh action. In All Apps, pin **weather** and open its tile. Swipe to Forecast, then Places. Add Helsinki and confirm the snow scene appears. Refresh twice to interrupt the bundled sample feed. Retry, go Home and reopen the app. Check the city, temperature and saved places.

- **Share the feature model.** [weather.ts](../examples/shared/launcher/weather.ts) owns the sample reports, city IDs, forecast, request state and landscape geometry. Each screen renders the same shapes using its platform's SVG components. The launcher owns saved records. Use stable, namespaced keys and handle missing or unknown IDs on restore.
- **Register new files in Expo.** [assets.mjs](../examples/expo/assets.mjs) copies named files only. It writes `model.ts` as `start-assets/launcher.ts` and adapts the model import in `weather.ts`. Check imports in the copied file, run `node examples/expo/assets.mjs` and typecheck Expo. Keep generated copies out of version control.
- **Control the pivot.** Pass `items`, `value` and `onValueChange` to `PhonePivot`. Web takes a `title` and keeps inactive panels mounted. Native puts a `PhonePart` with `part="title"` in `PhoneScreen.header`. Use `retainPanels` on native if visited children need to stay mounted. The selected panel sets the height on both platforms. Use `PhoneScreen.scrollRef` to reset the scroll when changing sections. Move focus to the active tab if a command hides the selected row, or to a neighboring row after deletion.
- **Handle interruptions.** Keep the last report visible during loading and failure. Cancel pending work on cleanup and when the route becomes inactive. Keep current data on the front of the tile and tomorrow’s high on the reverse. Test a refresh followed immediately by Home.
- **Check each runtime.** Run the route in Next.js, open the offline HTML and run the Expo consumer. React APIs available in the standalone bundle can differ from the Next.js runtime. For a focused check use `npx playwright test tests/e2e/launcher.spec.ts -g weather` and repeat the Expo test command above with `-t weather`.

### Calendar selection and motion

- Start in [the shared model](../examples/shared/launcher/model.ts). `calendarPeriod` derives the visible dates and events. Both consumers use the same local calendar logic, including month boundaries.
- [LauncherDemo](../examples/shared/launcher/LauncherDemo.tsx) and [Launcher](../examples/expo/Launcher.tsx) own the selected day and records so opening an editor does not reset the day. [Expo assets](../examples/expo/assets.mjs) copies the model and adapts the icon import.
- Compare [web Calendar](../examples/shared/launcher/Calendar.tsx) and [native Calendar](../examples/expo/LauncherApps.tsx). Both use `usePhoneView` for changing views, `PhonePart` for heading and body roles, `PhoneChange` for content updates and `usePhoneModal` for the menu. DOM scroll and native ScrollView calls stay local.
- Exercise a month boundary, an empty day, save, cancel and Back. Check the visible day, event count and return focus. Repeat with a short viewport, larger text and the keyboard open. Put fixed commands in the screen's bottom region and let the content scroll.

### Android Recents and Back

An app can cover Pane while its launch promise is pending. Android may reveal the launcher before that promise resolves. Keeping the whole board hidden until completion produces a blank return frame.

1. [The shared launcher hook](../packages/react/src/useLauncher.ts) owns departure, the pending visit, duplicate-launch protection and invalidation on Home.
2. [Native LauncherSurface](../packages/react-native/src/LauncherSurface.tsx) listens for backgrounding during a pending launch. It prepares the covered pane at zero speed. Replace the animated views once while covered. On Start this means the board. In All Apps it means the search header, letter headings and app rows. Keep the list, its row keys and the scroll containers mounted so Back preserves the query and scroll position. The prepared pane needs no second entrance on resume. The web renderer has no Android lifecycle subscription.
3. [HomeHost](../examples/expo/HomeHost.ts) bridges the [Kotlin module](../examples/expo/modules/pane-home/android/src/main/java/ui/pane/launcher/PaneHomeModule.kt). The foreground callback resolves the launch. Home clears search and returns to Start. Back can restore All Apps. A stale completion must never override Home.
4. Run the tests matching `under Recents` in [the Expo suite](../examples/expo/library.test.tsx). Follow the [device check](../examples/android-launcher/README.md#verification) for the first visible frame. Mocked lifecycle order alone cannot demonstrate screen presentation.

## Motion

Use the existing presets first. `launcherPreset(route)` selects a page style. `launcherMotion(from, to)` selects a transition between two routes. Both frames pass the same resolver.

```tsx
transitionFor={(from, to) => pageTransitions[launcherMotion(from, to)]}
```

[The page stack](../packages/react/src/phoneNavigation.ts) resolves a push once and stores the link for Back. An explicit link transition wins. Home skips intermediate detail transitions. Keep stable item IDs across the journey so the correct row or tile owns the handoff.

When a preset falls short, inspect [planPhoneMotion and phoneSample](../packages/react/src/phoneMotion.ts), role registration and the measured viewport before changing timings. Compare the [web player](../packages/react/src/PhonePage.tsx) and [native player](../packages/react-native/src/PhonePage.tsx). Check heading, body, selected item and fixed actions independently. A return must also work during a partially completed entrance.

See [Windows Phone motion](windows-phone-motion.md) for interaction settings and reference links. The [study scripts](../scripts/phone-study) may target historical versions and local inputs under ignored `quality-results/`. Check the input paths before running them. Use current builds for new evidence and label any missing reference.

### Tile size, feedback and page exits

Pair `PhoneStart responsive` on web and native. `fitTileLayout` resolves minimum dimensions using the parent width and text scale. Keep the persisted layout separate from the fitted one. Resize the same mounted board down and back up. Check focus and press target size with large text.

Supply immutable detail props through the stack render callback. `StackContent` preserves the previous render for Back and Home while the surrounding transition and destination continue to update. Data read directly from a store or context stays live. Exercise removal of the selected record in the same action as Home. Check that the prior title remains throughout the exit and the new board reflects the change.

Use `RadioGroup` from each package root for single selection. Share string labels and values, supply a web `name`, and check disabled options and selection after Back. Use `PhoneStart revealNew` to reveal a newly created tile on return. From a scrolled board, check both insertion away from the top and Back without insertion. Use `PhoneChange reveal` around a recovery message and its trailing action. Test that action at 200% text before scrolling by hand.

For changes within a screen, use a stable `PhoneChange` with a new `value` and a concise `announcement`. Supply `focusRef` for a specific focus target. Test normal and reduced motion, a disappearing action, a surviving input and inactive pages. The web browser entry and the generated native files should contain no client directives. The React server entry must preserve its client boundaries. Check the packed package in Vite and Next.

## Verification

Run a focused loop while editing. Replace the test pattern with the affected journey.

```sh
npm run build:library
npx vitest run tests/unit/Launcher.test.tsx tests/unit/PhoneMotion.test.ts tests/unit/StartWave.test.ts
node scripts/verify-mobile.mjs --install-only
(cd examples/expo && npx jest --runInBand --preset jest-expo/android -t 'under Recents')
```

Before handing off shared behavior run the following from the root.

```sh
npm run build:library
npm run typecheck
npm run lint:library
npm test
npm run test:mobile
```

The root suite includes launcher and motion tests missed by `test:library`. The [mobile verifier](../scripts/verify-mobile.mjs) packs and installs the SDK, refreshes assets, typechecks Expo, runs iOS and Android Jest presets and exports both bundles.

| Affected area    | Additional check                                                                                                                                                                                                  |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Web UI           | Install Chromium once with `npx playwright install chromium`. Run `npx playwright test tests/e2e/launcher.spec.ts tests/e2e/phone-kit.spec.ts` for desktop and mobile browser profiles.                           |
| Offline launcher | `npm run build:launcher` then `node scripts/check-launcher.mjs` exercises the standalone HTML with networking disabled.                                                                                           |
| Public package   | `npm run test:package` and `npm run test:bundle`. See [contributing](../CONTRIBUTING.md#verify-changes) for the broader site and release checks.                                                                  |
| Android host     | Follow [Pane Home verification](../examples/android-launcher/README.md#verification) on an isolated emulator. The device script installs the app and changes pins. Use physical hardware for frame pacing claims. |

Playwright starts its own server on port 3100. With a running checkout, set `ARTIFACT_BASE_URL` to the server's origin to reuse it. Avoid concurrent Next dev and production builds in one checkout because they share `.next`. If the phone motion tests fail only on a long-running server, compare with a fresh checkout, restart that server and repeat the failing journeys before changing motion timings.

Record the platform, journey, expected end state, tests run and any remaining gaps. A Pixel browser profile checks responsive web rendering. A native export checks bundling. Confirm device behavior separately.
