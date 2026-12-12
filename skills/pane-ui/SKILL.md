---
name: pane-ui
description: Build accessible React 19 tile layouts, dashboards, app launchers and live surfaces using the public Pane UI package.
---

# Build with Pane UI

Resolve guide links against your running docs server or [the project site](https://pane.ajmalhassan.com/). Prefer the same checkout as the installed package. Read the manifest from `@pane-ui/react/api.json` or the matching site's `/api.json`. Check the version and actual exports in the installed package. The board, PageHeader, Stack and Text APIs require the repository build until published. Use Node 24 and a React 19 project with CSS Modules. If your installed package lacks the necessary exports, run `npm ci && npm run build:library && npm pack ./packages/react` in the repository. Install the resulting tarball in the consumer. Do not import from the site or source tree.

1. Find a close example in `/llms.txt`. Open `/examples/<id>/source.md` for setup and all source files. Keep the relative paths. Choose `festival` for poster tiles, saved items and scroll restoration, `station` for a complete screen with a header, filters and saved items, `home` for controls, `dashboard` for editable layouts, `blog` for editorial content, `portfolio` for dialogs, `departures` for live updates or `start` for reversible navigation.
2. Import the base stylesheet once, then the optional board stylesheet. Wrap the surface in Theme. Keep interactive components inside a client boundary in React Server Component projects.
3. Use TileGrid for flow, TileBoard for explicit maps, or placeTiles for a list of spans. Each unique ID must fill a rectangle within its own group. A dot is empty. Keep items in meaningful reading order across breakpoints.
4. Use BoardLink for destinations, BoardButton for actions and Tile for static information. Keep artwork decorative. Put meaningful state in accessible names, descriptions, progress values or aria-pressed. Never nest controls inside links or buttons.
5. Keep native Tab behavior for launchers. Use navigation="spatial" with a named group of related actions. Preserve keyboard alternatives for drag gestures. Respect reduced motion and pause auto-updating surfaces. Let useTileNavigation finish exits before unmounting a board.
6. Check the result at 320px and desktop width, with enlarged text, keyboard only and reduced motion. Verify Back restores focus, empty and error paths work, and interactions change real state. Typecheck against the installed package.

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

Give each tile a catalog of allowed sizes. Derive both the map and the items from the same layout array. Keep the edit control outside the tile. In an app with storage, parse saved JSON defensively and fall back to the initial layout if validation returns null.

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
