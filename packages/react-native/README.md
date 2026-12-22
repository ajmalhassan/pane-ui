# @pane-ui/react-native

Build Windows Phone–inspired interfaces for Android and iOS with React Native. This public alpha uses React Native primitives and has no Expo runtime dependency. APIs may change before 1.0.

For a tile board that opens pages, jump to the [Phone SDK example](#phone-sdk). The [phone guide](https://pane.ajmalhassan.com/docs/phone#updating-data-on-the-way-home) shows how to update tile counts during a return.

## Try it

Install the alpha in an existing React Native project.

```sh
npm install @pane-ui/react-native@alpha
```

The peer dependencies are React `^19.3.0` and React Native `^0.88.2`. The [Expo example](https://github.com/ajmalhassan/pane-ui/tree/main/examples/expo) uses Expo 58, React 19.3.0 and React Native 0.88.2. Import components directly from the native package. No web stylesheets are required.

```tsx
import { PageHeader, Stack, Text, Theme, Tile } from "@pane-ui/react-native";

export function Tasks({ openTasks }: { openTasks: () => void }) {
  return (
    <Theme mode="dark" accent="blue" style={{ flex: 1 }}>
      <Stack inset>
        <PageHeader heading="start" context="MY DAY" />
        <Tile
          label="tasks"
          onPress={openTasks}
          accessibilityLabel="Open three tasks"
        >
          <Text variant="metric" tone="onAccent">
            3
          </Text>
        </Tile>
      </Stack>
    </Theme>
  );
}
```

Place screens inside your app's safe area and scroll container. The [Expo showcase](https://github.com/ajmalhassan/pane-ui/tree/main/examples/expo) has a complete example.

## Build a Start board

Use TileBoard when the layout needs small shortcuts, squares and wide tiles in the same row. Each item has a stable id and a span in square cells. The board measures its container unless you supply width.

```tsx
import { TileBoard, Text, Pressable } from "@pane-ui/react-native";

export function Launcher({ open }: { open: (id: string) => void }) {
  return (
    <TileBoard
      columns={6}
      appear
      layout={[
        { id: "people", span: { columns: 2, rows: 2 } },
        { id: "photos", span: { columns: 4, rows: 2 } },
      ]}
      renderTile={({ id }) => (
        <Pressable
          onPress={() => open(id)}
          style={{
            flex: 1,
            justifyContent: "flex-end",
            padding: 8,
            backgroundColor: id === "people" ? "#006cc4" : "#00717f",
          }}
        >
          <Text tone="onAccent">{id}</Text>
        </Pressable>
      )}
    />
  );
}
```

Set `show` to false to turn the tiles away in reverse order. The board honors reduced motion and drops stale animation callbacks. By default it unmounts the tiles after exit.

For a frequently revisited screen, `retainSpace` keeps the hidden children mounted, inert and out of the accessibility tree. It works on both TileBoard and Transition. Pause any live content while hidden. Keeping images mounted trades memory for less work on return.

The Expo example starts both screens together and delays the incoming one by slightly less than the outgoing duration. Use `tileBoardDuration(layout.length)` for the board's nominal turn time in milliseconds. The entrance `delay` is extra. Use `onExited` to transfer interaction and layout ownership. Both motion and delay are skipped with reduced motion.

- TileMosaic fills a parent with evenly sized square-grid cells. Use nine children for a three-by-three contact sheet.
- FlipArtwork fills a positioned parent. Pass decorative front and back nodes, paused, delay and duration. Time values are in milliseconds. With `motion="phone"`, each turn reaches the edge at 250 ms and lands at 750 ms, even when the wait changes. The standard turn takes 6% of the cycle. The minimum cycle is 3000 ms. Pausing lets the active turn finish and holds that face. Provide the accessible label on the parent.
- placeTiles, applyTileEdit and restoreTileLayout share the web implementation. Provide a catalog of allowed sizes. Keep undo history, storage and navigation in the application.

## Component contracts

| Export                    | Usage                                                                                                                                                                                                                                                                                              |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Theme, useTheme           | Set mode to dark (default), light or system. Accents are blue, green, violet, magenta and orange. Nested themes inherit unset values. The hook returns mode, accent, colors, spacing and reduceMotion. The system and any parent can require reduced motion. Outside a theme, animation stays off. |
| Text, Stack, PageHeader   | Text variants include caption, body, lead, title, metric and display. Text inside an accent tile defaults to the onAccent color. Stack supports inset and tight, normal or loose gaps. PageHeader takes a heading and optional context, description and actions.                                   |
| Pressable, Button, AppBar | Pressable accepts native pressable props with contact tilt and a minimum target of 48 logical units by default. Button takes a label and accent or subtle variant. AppBar wraps actions. Place navigation and back handling in the host.                                                           |
| Tile, TileGrid            | A tile with onPress or onLongPress is interactive. Give it a clear accessible name. Use presentational children inside actions. Supply the grid with ordered items containing a unique id, content and optional column span. Defaults are minTileWidth 140 and maxColumns 4.                       |
| RevealTile                | Supply label, front and back. Use defaultRevealed for local state or revealed and onRevealedChange for controlled state. Only the visible face mounts.                                                                                                                                             |
| LiveTile                  | Supply label, a stable accessibleLabel summarizing the information and an array of decorative items. Press to pause or resume. Use defaultPaused or paused with onPausedChange. The interval defaults to 5000 ms with a minimum of 1000 ms. Pass paused when a mounted route is hidden.            |
| Pivot, Panorama           | Items have unique id, label and children. Use defaultValue or control value with onValueChange. By default only the selected panel stays mounted. Pass `retainPanels` to keep visited panels mounted. Panorama also responds to horizontal swipes.                                                 |
| Transition, Stagger       | Use show to mount or exit. Presets are turnstile, slide, continuum and fade. Set appear for entrance on mount. Duration and delay use milliseconds. An interrupted run drops its completion callback. Stagger wraps each child with a delayed entrance.                                            |

For one choice from a list, import `RadioGroup` from `@pane-ui/react` or `@pane-ui/react-native`. Give each option a unique string value. Use `value` and `onValueChange` to keep the selection through Back, or `defaultValue` for local state. On web, `name` groups the form inputs. Native groups by component and uses string labels and descriptions.

```tsx
<RadioGroup
  label="Passengers"
  name="passengers"
  value={count}
  onValueChange={setCount}
  options={[
    { value: "1", label: "One passenger" },
    { value: "2", label: "Two passengers", disabled: seats < 2 },
  ]}
/>
```

Set `disabled` on the group to lock all choices. Use `description` for instructions and `error` for validation feedback. On native, `required` adds a visible marker. Validate in your submit handler. The native `inputRef` points to the enabled selection or the first enabled option.

Use the controlled `Checkbox` from `@pane-ui/react-native` for an individual selection. The mark and label share a single accessible target. Pass `disabled` to prevent changes, `style` for the row and `labelStyle` for the text. The parent owns the checked value.

```tsx
<Checkbox label="Pick up apples" checked={inCart} onValueChange={setInCart} />
```

Wrap strings in Text. Keep live content noninteractive and supply essential details elsewhere when motion is disabled. Use a localized application label for each control. To translate LiveTile controls, pass a labels object containing pause, resume, paused, playing, pauseHint and resumeHint. The defaults are English.

MIT licensed. Independent of Microsoft.

## Controlled tile navigation

Use the same public board for a data dashboard or launcher. The host owns the selected ID. Returning to null restores the board. Keep the layout reference stable between edits.

```tsx
import { useState } from "react";
import {
  Button,
  PageHeader,
  Stack,
  Text,
  Tile,
  TileHub,
  useTileLayout,
} from "@pane-ui/react-native";

const span = { columns: 2, rows: 2 };
const tiles = [{ id: "today", sizes: [span] }];
const initialLayout = [{ id: "today", span }];

export function Today() {
  const [page, select] = useState<string | null>(null);
  const editor = useTileLayout({ tiles, initialLayout });
  return (
    <TileHub
      columns={2}
      layout={editor.layout}
      selectedLast
      value={page}
      onValueChange={select}
      header={<Text variant="title">my day</Text>}
      renderTile={({ id }, size, { open }) => (
        <Tile label={id} onPress={open} style={size}>
          <Text variant="metric">3</Text>
        </Tile>
      )}
      renderDetail={(id, { back }) => (
        <Stack>
          <PageHeader heading={id} />
          <Button label={"Back from " + id} onPress={back} />
        </Stack>
      )}
    />
  );
}
```

- Use `active` from either renderer to suspend work offscreen. Keep the board mounted between screens. Set `onHandoff` to reset or restore the host scroll position. Android Back and routing stay in the host. The optional `empty` slot appears when the last tile is removed.
- Use `mode="start"` on TileHub for the [position-based Start wave](https://github.com/ajmalhassan/pane-ui/blob/main/docs/windows-phone-motion.md#start-tile-wave). The hub holds the tapped tile by default and starts the page when that wave finishes. A standalone TileBoard takes `mode="start"` and `launchTile`. Use `onExited` for handoff. The board measures against the enclosing StartPager or the window and remembers the scrolled position for Back.
- In the default mode, `selectedLast` holds the launching tile while its neighbors leave. On a standalone TileBoard, pass `launchTile` with a matching ID and use `tileBoardDuration(count, true)` for that timing.
- Outside Start, the default `titleTransition="turnstile"` makes the heading turn into place near its final position. Use `PageHeader` or a custom `<ContinuumTitle variant="display" accessibilityRole="header">{name}</ContinuumTitle>` for the heading. Wrap the first content rows in `PageBody` to let the title arrive first.
- Choose `titleTransition="drop"` on a nested hub when the title should enter from above after the content and leave downward on Back. Use a wrapper with `overflow: "hidden"` to clip the moving title to its line.
- Opt into `titleTransition="continuum"` to move a matching `Tile` label into a `PageHeader` heading. Custom tiles can supply a `ContinuumTitle` with the same text as the destination. Use one short single-line pair per detail. Different text or unavailable measurements fall back to a turn. Reduced motion skips all three transitions.
- `useTileLayout` takes a stable catalog, a validated initial layout and optional `resetLayout` and `onLayoutChange`. Its edit, undo, redo and reset commands return whether anything changed. Inspect `canUndo` and `canRedo` before enabling commands. History holds up to 50 edits. A new edit clears redo. The host stores snapshots and remounts with a new key when changing documents.
- Use `retainPanels` on Pivot or Panorama for local drafts. Hidden panels remain mounted and their effects can still run. Pause expensive work when inactive. Removing an id discards its state. A canceled drag can mount a preview without adding it to the retained set. Store anything that must survive leaving the whole hub outside the component.
- `<Pivot variant="phone" />` leads with the selected heading on arrival in a TileHub detail and slides in the next panel separately on tab changes. Horizontal drags preview the adjacent panel, including across the last tab. Selection changes on release. A short slow drag or canceled gesture returns to the selected tab. A controlled parent can decline the change. Reduced motion preserves swipe selection without movement. Use short labels and provide a wrapping default pivot for enlarged text.

### List to detail

Use `ListDetail` inside a `Theme` for a short list and its detail pages. Supply stable item IDs, row content and a detail renderer. The navigator handles selection, native motion, scrolling, reduced motion, Android Back and hiding the inactive screen from touch and accessibility.

```tsx
import { Button, ListDetail, Text } from "@pane-ui/react-native";

export function Directory({ width }: { width: number }) {
  return (
    <ListDetail
      width={width}
      layout="panorama"
      header={<Text variant="display">people</Text>}
      items={[{ id: "mira", name: "Mira Khan", city: "Kochi" }]}
      renderRow={(person) => ({
        accessibilityLabel: "Open " + person.name,
        label: <Text variant="lead">{person.name}</Text>,
      })}
      renderDetail={(person, back) => ({
        title: <Text accessibilityRole="header">{person.name}</Text>,
        body: (
          <>
            <Text>{person.city}</Text>
            <Button label="Back to contacts" onPress={back} />
          </>
        ),
      })}
    />
  );
}
```

- The default page layout holds the label as its preview fades, then brings in content before the heading. See [Messaging](https://github.com/ajmalhassan/pane-ui/blob/main/examples/expo/Messaging.tsx). Choose `layout="panorama"` for a diagonal label exit and rising full-size content, as in [People](https://github.com/ajmalhassan/pane-ui/blob/main/examples/expo/PeopleHub.tsx). Horizontal movement follows the reading direction.
- Use `leading`, `trailing`, `preview` and `section` on a row for secondary content. A detail's optional `header` arrives with its body and stays below the title when scrolling. Each screen can supply a `bar` with separate `background` and `actions`. Use `barHeight` to size both the bar and its travel.
- Pass `value` (an ID or `null`) and `onValueChange` to control routing. Omit `value` for local navigation. Use `renderFooter` for controls outside the viewport. Its argument is the Back callback on detail and `null` on the list. Set `handleHardwareBack={false}` when your router owns Android Back.
- The list stays mounted at its scroll position. The viewport height defaults to five thirds of the supplied width. Set `height` for other aspect ratios. All rows mount together. For virtualized feeds or custom layouts, use the motion hook directly.

#### Custom layouts

Use `const motion = useListDetailMotion({ open, width, layout })` inside a Theme. Keep the detail mounted while `motion.present` is true so Back can complete.

- Render both screens in the same clipped viewport. Apply the returned styles to separate `Animated.View` layers. Use `list` for the heading, `preview` for secondary text and `selected` for the selected label. Keep the label outside both fading layers.
- Use `detail` for the incoming content and `detailTitle` for the heading. Clip the top of the title's container at the status area. Nest `listActions` inside `listBar` and `detailActions` inside `detailBar` so the icons settle independently.
- The host disables touch and hides inactive descendants from accessibility. The hook runs opacity and transform tracks on one native clock. Back from a settled detail drops the content. Reversing in flight retraces the current path. Reduced motion switches directly to the destination.

### Gallery

Use `Gallery` for a collection with album covers, a four-column grid and a full-size viewer. It owns the selected IDs, swipe gestures, transitions and Android Back. Supply your own image renderer. The package does not request photo permissions.

```tsx
import { Image, StyleSheet } from "react-native";
import { Gallery, Theme } from "@pane-ui/react-native";

type Picture = { id: string; label: string; uri: string };

function Portfolio({ width, items }: { width: number; items: Picture[] }) {
  return (
    <Theme mode="dark">
      <Gallery
        width={width}
        albums={[{ id: "travel", label: "Travel", items }]}
        sections={[{ id: "all", label: "all", items }]}
        renderImage={(picture, fit) => (
          <Image
            source={{ uri: picture.uri }}
            style={StyleSheet.absoluteFill}
            resizeMode={fit}
          />
        )}
      />
    </Theme>
  );
}
```

- Give albums and sections stable, distinct IDs. The built-in Albums tab uses `gallery-albums`. Photo IDs must be unique within a collection. The first item supplies its cover. Use `title` and `albumsLabel` to customize the headings.
- Both the phone pivot and the viewer follow a horizontal drag, including wraparound and reversals. Back from a photo returns to the mounted grid. Back from an album grid returns to the covers. Direct sections such as All are already at the root.
- The optional `gridBar` and `photoBar` accept the same background, actions and style as `ListDetail`. Use `renderFooter` for navigation outside the clipped viewport. It receives the level, Back callback or null, zero-based photo index (−1 outside the viewer), count and optional previous and next callbacks. See [PhotosHub](https://github.com/ajmalhassan/pane-ui/blob/main/examples/expo/PhotosHub.tsx) for accessible alternatives to gestures.
- The viewport defaults to a height of five thirds of its width. Grids mount all thumbnails in the current collection. Use thumbnail-sized sources for `cover` and higher resolution sources for `contain`. The [motion hook](https://github.com/ajmalhassan/pane-ui/blob/main/packages/react-native/src/useGalleryMotion.ts) can also drive a custom virtualized grid.
- For a custom viewer, call `useGalleryMotion({ open, height })` inside a Theme. Keep the underlying grid still. Above it, mount a full-height black mask and an opaque full-height photo layer while `present` is true. Apply `mask` and `photo` to their respective Animated views. Clip the viewport. Apply `gridBar` and `photoBar` to the bottom bars and `actions` inside the viewer bar. The motion clock handles interruptions and reduced motion.

### Start and All Apps

Use `StartPager` in a bounded view. Give each page its own vertical `ScrollView`. Supply tap controls alongside the gesture. The [Expo example](https://github.com/ajmalhassan/pane-ui/blob/main/examples/expo/App.tsx) also handles Android Back, search and launch from a filtered list.

```tsx
const [page, setPage] = useState<StartPage>("start");

<StartPager
  value={page}
  onValueChange={setPage}
  disabled={editing || appOpen}
  start={<ScrollView>{tiles}</ScrollView>}
  apps={<ScrollView>{appList}</ScrollView>}
/>;
```

Import `StartPager` and `type StartPage` from `@pane-ui/react-native`. Both pages remain mounted. Gate timers and expensive effects using `page`. External selections take 750 ms. Releasing a drag settles over 350 ms. Reduced motion keeps selection and removes visible travel. See the [motion guide](https://github.com/ajmalhassan/pane-ui/blob/main/docs/windows-phone-motion.md#start-and-all-apps).

## Phone SDK

Use a bounded parent inside your safe area. This board owns the launch and return. Keep changing data above the frame so tile counts stay current on Back. Give each wide tile four columns and each square two on a four-column board. Add `responsive` to `PhoneStart` to enlarge spans for the measured parent width and system font scale. For longer labels try `responsive={{ minWidth: 144, minHeight: 168 }}`. Both minima default to 140 layout units at normal text size. Keep the original spans in your data and apply the returned size to the entire press target. `fitTileLayout` exposes the same calculation for custom boards.

Inside a scrolling `PhoneScreen`, use `<PhoneStart {...presence} revealNew />` when completing a task adds a tile. Keep the board mounted with stable IDs. On return it reveals the first added ID in input order. Web also focuses its first available control. First render, ordinary Back, removals and reordering leave the scroll position alone.

For an inline result use `<PhoneChange reveal value={result}>` around the message and its action. The active screen reveals the panel on a value change. Place the recovery action last so it remains reachable when the panel is taller than the viewport. Keep `followEnd` for conversations where the latest message should stay visible.

Pass immutable data through the frame's `render` callback. On a successful action call `if (nav.home()) dispatch({ type: "complete" })` in one handler. The stack holds the outgoing render through Home and Back. Local state and subscriptions remain live. For in-place updates use `<PhoneChange value={step} announcement={result}>{content}</PhoneChange>`. To move screen reader focus, use `focusRef` with a mounted accessible host. A value change triggers the feedback even with motion off.

```tsx
import {
  Button,
  PhoneFrame,
  PhonePart,
  PhoneScreen,
  PhoneStart,
  Pressable,
  Text,
} from "@pane-ui/react-native";

const board = ["today", "saved"].map((id) => ({
  id,
  span: { columns: 2, rows: 2 },
}));

export function Planner() {
  return (
    <PhoneFrame
      initialRoute="home"
      navigationBar={false}
      renderStart={(nav, presence) => (
        <PhoneScreen>
          <PhoneStart
            {...presence}
            responsive
            columns={4}
            layout={board}
            renderTile={({ id }, size) => (
              <Pressable
                style={[size, { backgroundColor: "#006cc4" }]}
                accessibilityRole="button"
                accessibilityLabel={id}
                onPress={() => nav.navigate(id, { selectedId: id })}
              >
                <Text style={{ color: "white" }}>{id}</Text>
              </Pressable>
            )}
          />
        </PhoneScreen>
      )}
      render={(route, nav) => (
        <PhoneScreen>
          <PhonePart part="heading">
            <Text accessibilityRole="header" variant="display">
              {route}
            </Text>
          </PhonePart>
          <PhonePart part="row">
            <Button label="Back" onPress={nav.back} />
          </PhonePart>
        </PhoneScreen>
      )}
    />
  );
}
```

The default turn lasts 216 ms. The heading leads the rows. The detail fades down on Back, and you can tap another visible tile during the 300 ms return. Pass `speed={0.25}` to the frame for inspection or `speed={0}` for immediate changes. The system reduced-motion setting takes priority. Supply custom transitions only for routes that need them.

Import phone primitives from `@pane-ui/react-native`. Try **Examples → Phone SDK** in [Expo](https://github.com/ajmalhassan/pane-ui/blob/main/examples/expo/PhoneStudio.tsx). For a full launch see [Start and All Apps](https://github.com/ajmalhassan/pane-ui/blob/main/examples/expo/App.tsx). Both use the same timing planner as [the React library](https://github.com/ajmalhassan/pane-ui/blob/main/content/docs/phone.mdx).

- A `TileHub` with `mode="start"` waits for the selected tile's actual completion, then measures the app. Use `pagePreset="hub"` for a panoramic introduction. Its optional `renderStart` callback can supply a different launch surface such as an All Apps list in a `PhonePage` with `preset="apps"`.
- Mark the small app name with `<PhonePart part="title">`, the big section heading with `part="heading"` and individual rows with `itemId`. Use unique IDs per page. Wrap text with `Text`. Only outermost parts register. ListDetail marks its optional `appTitle`, `header` and rows separately. Unmarked pages fall back to a single turn.
- For deeper navigation, give `PhoneFrame` a bounded parent, `initialRoute` and a `render(route, nav)` callback. Use `nav.navigate(route, { selectedId })`, `nav.back()` and `nav.home()`. Each visit keeps its state until popped. Pause audio and timers when `nav.active` is false. Android Back checks the active stack and its registered handlers. Use `PageStack` alone for an embedded stack.
- Supply `renderStart={(nav, presence) => ...}` on PhoneFrame and spread `{...presence}` on PhoneStart along with layout, width and renderTile. PhoneStart inherits the frame’s version and speed. Speed scales the full launch including the stagger. Zero and reduced motion settle immediately.
- Use `PhonePanorama` for the layered title and background, or `PhonePivot` for the compact view. Both use the existing Pivot item shape. The native components accept React Native views and accessibility props.
- `SettingsPage`, `TextBox`, `ToggleSwitch`, `ListPicker`, `AccentPicker`, `LoopingSelector`, `DatePicker`, `TimePicker`, `FullScreenPopup` and `MessageBox` are available independently. Dates use local time and US formatting. `PhoneFrame` accepts one of the 20 phone accents through `accent`. A standalone Theme accepts `phoneAccent`.

Omit `version` for smooth motion. The frame and board also accept explicit 8.1 and 8.0 reference profiles. Use the 16 shared `phoneGlyphs` paths with your preferred SVG renderer. Device scheduling, native text layout, popup placement and gesture handling still need device-level comparison.

### Launcher and live tiles

Open **All apps → Launcher** in [Expo](https://github.com/ajmalhassan/pane-ui/blob/main/examples/expo/Launcher.tsx). The optional `@pane-ui/react-native/launcher` entry exports `LauncherSurface`, `launcherLayout`, `restorePins`, `editPins`, `indexApps` and `measureFrames`. Give the surface a measured width inside `PhoneFrame.renderStart`. Keep the app catalog, page and saved pins in the host. The sample uses AsyncStorage. An empty layout is valid.

Hold a tile for 550 ms, drag across rows or pause at the edge to scroll. Release commits one layout update. Back or gesture cancellation discards the preview. Select **Edit tiles** for button-based movement. Set `options` from `readStartOptions()` and pass `onOptionsChange` for folders, label edits, hidden apps, layout lock, wallpaper and four or six columns. Store the pair of pins and options in the host. `restoreStartSnapshot(value, apps, complete)` validates both. Keep `complete` false while any installed profile is unavailable. See the [motion guide](https://github.com/ajmalhassan/pane-ui/blob/main/docs/windows-phone-motion.md#rearranging-start) for drag and cancellation checks.

`@pane-ui/react-native/live` exports `LiveFace` and `liveTrack` for turns, portrait cells and photo pans. Pass the `active` flag from the third argument of `renderArt` to the live face. For SVG icons, `@pane-ui/react-native/icons` supplies 74 Phosphor paths in a 256-unit view box and a command map. Choose a native SVG renderer in the consumer. Neither SVG nor storage is a library runtime dependency.

The [Android Home example](https://github.com/ajmalhassan/pane-ui/blob/main/examples/android-launcher/README.md) uses this SDK directly. It shares the Expo launcher and adds a Kotlin module for installed apps, launch and return, package changes and Home intents. Expo Go and iOS keep the local catalog. All Apps uses a virtualized list with precomputed letter offsets.
