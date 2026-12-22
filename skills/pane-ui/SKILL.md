---
name: pane-ui
description: Build accessible React 19 tile layouts, dashboards, app launchers and live surfaces using the public Pane UI package.
---

# Build with Pane UI

Resolve guide links against your running docs server or [the project site](https://pane.ajmalhassan.com/). Prefer the same checkout as the installed package. Read the manifest from `@pane-ui/react/api.json` or the matching site's `/api.json`. Check the version and actual exports in the installed package. Install `@pane-ui/react@alpha` for the board, PageHeader, Stack and Text APIs. Use `0.1.0-alpha.3` or later for the phone, launcher, live and icons entry points. Use Node 24 and a React 19 project with CSS Modules. If your installed package lacks the necessary exports, run `npm ci && npm run build:library && npm pack ./packages/react` in the repository. Install the resulting tarball in the consumer. Do not import from the site or source tree.

1. Find a close example in `/llms.txt`. Open `/examples/<id>/source.md` for setup and all source files. Keep the relative paths. Choose `airwaves` for a complete TileHub with playback and reversible navigation, `festival` for poster tiles, saved items and scroll restoration, `station` for a complete screen with a header, filters and saved items, `home` for controls, `dashboard` for editable layouts, `blog` for editorial content, `portfolio` for dialogs, `departures` for live updates or `start` for reversible navigation.
2. Import the base stylesheet once, then the optional board stylesheet. Wrap the surface in Theme. Keep interactive components inside a client boundary in React Server Component projects.
3. Use TileGrid for flow, TileBoard for explicit maps, or placeTiles for a list of spans. Each unique ID must fill a rectangle within its own group. A dot is empty. Keep items in meaningful reading order across breakpoints.
4. Use BoardLink for destinations, BoardButton for actions and Tile for static information. Keep artwork decorative. Put meaningful state in accessible names, descriptions, progress values or aria-pressed. Never nest controls inside links or buttons.
5. Keep native Tab behavior for launchers. Use navigation="spatial" with a named group of related actions. Preserve keyboard alternatives for drag gestures. Respect reduced motion and pause auto-updating surfaces. Let useTileNavigation finish exits before unmounting a board.
6. Check the result at 320px and desktop width, with enlarged text, keyboard only and reduced motion. Verify Back restores focus, empty and error paths work, and interactions change real state. Typecheck against the installed package.

## Design a hub around real state

Before choosing components, write down what each tile reveals, what changes it and what opens on activation. Give priority to the most useful live state. A receipt tile opens that receipt. A pin survives reload and shortcuts the saved item. For a phone-style board count in small cells. Use 1×1 for an icon action, 2×2 for a standard square and 4×2 for a wide summary. Four small tiles share the footprint of one square including the gutters. Give each its own item, label and animation track. See the [Airwaves maps](/docs/tile-hub#small-square-and-wide-tiles). Use a list for receipt lines. Do not repeat the same destinations as tabs. Reserve Pivot for peer views that change the content under the same heading.

Design [responsive maps](/docs/tiles#responsive-tile-maps) in each TileBoard or TileHub group. Use `rows` by default and add `rowsAt` only for layouts that change. The smallest matching board width wins (`wide` ≤1080px, `medium` ≤810px, `narrow` ≤540px). Keep the same IDs and one `items` array. Set `stackAt` independently for the groups. Check the board one pixel above and at each limit, then resize with a tile focused.

Start a single-level launcher with `Theme` and [TileHub](/docs/tile-hub). Pass `value={null}` for home, an item ID for detail and update the value in `onValueChange`. Assign either `detail` or an in-place `onClick` per item. Keep data above the hub so the board tells the truth on return. The hub supplies the heading, margins, tile wave, back control and focus handoff. Use `treatment="poster"` behind art labels or `treatment="glyph"` with one SVG. Pair detail content with `Split`. For actual URLs keep BoardLink and native navigation.

Use TileCollection with stable IDs for filtered records, TileBoard for a composed hub. Use ContentTile with a BoardLink or BoardButton plus a sibling `action`. Prefer QuantityStepper to hand-built Add and increment controls. See `/examples/shop/source.md`. Use `context` for a short price, `updateKey` for refreshed tile content, `linearize` for text-heavy boards, and PivotList variant="display" for large section headings. Keep labels in flow.

Check three moments in a running browser. Change a count without moving the pressed target. Open the exact item shown. Return to the same item, scroll position and filter with the wave retracing its edge. Prefer Pane's built-in presence, press, slide and reflow motion. Skip replay on unrelated edits. Test with reduced motion too.

## Next.js and form controls

Use the [Plum Market source](https://github.com/ajmalhassan/pane-ui/tree/main/examples/next) for server routes and checkout. Import styles once in the root layout. Keep interactive state inside a client boundary. Use ButtonLink, BackLink, AppBarLink, TileLink or BoardLink with `as={Link}` from next/link and a string href. For receipt rows use `List density="compact"` and `action={{ type: "link", as: Link, href }}`. Each destination gets one anchor. Keep related actions outside it. Key a Transition by pathname when the router replaces the page. Skip the first entrance, reverse on return and restore the original link in the selected panel.

For React Hook Form, use register on TextField and [Controller on RadioGroup](/docs/selection#react-hook-form) with `inputRef={field.ref}`, name, value, onBlur and onValueChange. Try invalid submission, server rejection, offline retry and a second submit during loading. Check the installed manifest for these additions.

## Build the screen before styling it

Start with `Theme` → `Stack inset width="app" gap="loose"` → `PageHeader` → content. Keep a single clear page title. Use `PageHeader` with `level={2}` if the host page already has an h1. Choose `size="hero"` for a landing view, standard for an app and compact for a small pane. Author short lowercase navigation headings and preserve names. Use context for a date or place and actions for controls. Skip decorative labels.

Use `Text` for copy with `as="p"` for paragraphs, `variant="caption"` for metadata, `lead` for intros, `title` inside a native heading or action, and `metric` for a number. Let controls and content inherit the Theme font. Use `Stack` gaps tight for related values, normal for rows and loose for sections. Leave fonts, weights and letter spacing to the components. Keep custom CSS focused on layout, artwork and intentional colors. Favor one clear focal point, square geometry and a consistent accent. Check 320px, larger type, contrast and keyboard navigation.

```tsx
import { Theme, Stack, PageHeader, Text } from "@pane-ui/react";
import "@pane-ui/react/styles.css";

export function ReadingRoom() {
  return (
    <Theme mode="dark">
      <Stack inset width="app" gap="loose">
        <PageHeader heading="reading room" context="City library" />
        <Stack gap="tight">
          <Text variant="metric">12</Text>
          <Text as="p" variant="caption">
            books on hold
          </Text>
        </Stack>
      </Stack>
    </Theme>
  );
}
```

Use `width="reading"` for longer articles. Width and inset are opt-in on Stack. Native headings keep their browser margins outside PageHeader. Start from the `themeDefaults` in the manifest. Use `--wp-surface`, `--wp-foreground`, `--wp-muted`, `--wp-border`, `--wp-accent-text` and `--wp-space-normal` for custom layout. Confirm light and dark contrast if changing colors. See `/docs/typography` and `/examples/station/source.md`.

## Moving between related views

Use `Pivot` for sibling views. Give `PivotList` an accessible name and pair each `PivotTrigger` with a mounted `PivotPanel` using the same value. Pivot slides both panels and the selection line by default. Keep shared titles, inputs and toolbars outside the panels. Changing a search query or updating data within a view should leave it in place. Use Panorama for a wider canvas with drag and swipe.

Check both directions and reverse midway. Check keyboard focus, long and short panels, and reduced motion. See `/docs/pivot` and `/examples/blog/source.md`.

For a reader, inspector or other replacing view, use `ViewTransition` with a stable `viewKey`. Pass `direction="backward"` on return. The old screen stays mounted and inert through the slide, so give each screen distinct IDs and refs. Keep shared state and controls outside and restore focus on Back. For a layout change, wrap the collection in `Reflow` and set `data-reflow={item.id}` and `key={item.id}` on each moving item. Commit changes from the owner of Reflow. Keep typing, playback and value changes stationary. See `/docs/transition`, `/examples/inbox` and `/examples/dashboard`.

For a long list, save the triggering item's ID and scroll position. Restore them in `ViewTransition.onSettled` after the returning view reaches its natural height. Handle missing items and respect focus changes during travel. Use a trigger ref for Pivot focus and unique IDs across mounted panels. A standalone BoardLink can use an aspect ratio with a separate sibling action. See `/examples/festival/source.md`.

## Minimal board

```tsx
"use client";
import { useState } from "react";
import { Theme, TileBoard, BoardButton, BoardLink } from "@pane-ui/react";
import "@pane-ui/react/styles.css";
import "@pane-ui/react/tiles.css";

export default function App() {
  const [on, setOn] = useState(false);
  return (
    <Theme mode="dark">
      <TileBoard
        groups={[
          {
            rows: ["lamp lamp notes"],
            items: [
              {
                id: "lamp",
                content: (
                  <BoardButton
                    label="Lamp"
                    aria-pressed={on}
                    onClick={() => setOn(!on)}
                  >
                    {on ? "On" : "Off"}
                  </BoardButton>
                ),
              },
              {
                id: "notes",
                content: <BoardLink href="/notes" label="Notes" />,
              },
            ],
          },
        ]}
      />
    </Theme>
  );
}
```

Supply a real Notes route. Application code owns data, routes and persistence. Validate any restored user layout with restoreTileLayout before rendering.

## Editable board

For direct manipulation start with `EditableTileBoard` and `useTileLayout`. See `/docs/tile-editor` and `/examples/dashboard/source.md`. Supply a stable catalog with allowed sizes in cycle order, the first being the pin default. Fit every size into the narrowest columnsAt width. Keep edit, move and pin buttons available, announce committed edits and save only on request. The board supplies hold, drag preview, corner commands, keyboard editing, focus recovery and inverse pin motion.

For a launcher, return native destinations from `link(tile)`, pass `sequence={boardProps}` from useTileNavigation and split groups by their start indexes with `sections`. See `/examples/start/source.md`. The Start example saves after committed edits and calls reload on external storage changes.

For a custom arrangement without gestures, give each tile a catalog of allowed sizes. Derive both the map and the items from the same layout array. Keep the edit control outside the tile. In an app with storage, parse saved JSON defensively and fall back to the initial layout if validation returns null.

```tsx
"use client";
import { useState } from "react";
import {
  Theme,
  TileBoard,
  BoardButton,
  Button,
  applyTileEdit,
  placeTiles,
  type TileLayout,
} from "@pane-ui/react";
import "@pane-ui/react/styles.css";
import "@pane-ui/react/tiles.css";

const sizes = [
  { columns: 1, rows: 1 },
  { columns: 2, rows: 1 },
];
const devices = [
  { id: "Projector", sizes },
  { id: "Speakers", sizes },
];
const initial: TileLayout = devices.map(({ id }) => ({ id, span: sizes[0] }));

export default function Room() {
  const [layout, setLayout] = useState(initial);
  const [on, setOn] = useState<Record<string, boolean>>({});
  const wide = layout[0].span.columns === 2;
  return (
    <Theme>
      <Button
        onClick={() =>
          setLayout(
            applyTileEdit(
              layout,
              {
                type: "resize",
                id: "Projector",
                span: sizes[wide ? 0 : 1],
              },
              devices,
            ),
          )
        }
      >
        {wide ? "Shrink projector tile" : "Widen projector tile"}
      </Button>
      <TileBoard
        groups={[
          {
            rows: placeTiles(layout, 2),
            items: layout.map(({ id }) => ({
              id,
              content: (
                <BoardButton
                  label={id}
                  aria-pressed={!!on[id]}
                  onClick={() => setOn({ ...on, [id]: !on[id] })}
                >
                  {on[id] ? "On" : "Off"}
                </BoardButton>
              ),
            })),
          },
        ]}
      />
    </Theme>
  );
}
```
