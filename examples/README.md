# Pane UI examples

[Plum Market](next/README.md) is a standalone Next.js App Router storefront. Run `npm run example:next` from the root to try server rendering, checkout and order recovery against a fresh package tarball.

[Run the Vite starter](vite/README.md) with Node 24 and React 19. All eighteen examples use the local build of `@pane-ui/react`. Start from the matching source revision when copying a recipe. The board and typography APIs require this build.

| Example            | Source                                            | Try this                                                                   | Components worth studying                                         |
| ------------------ | ------------------------------------------------- | -------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Airwaves           | [AirwavesExample](shared/AirwavesExample.tsx)     | Play a station, adjust the mix, save it and set a sleep timer              | TileHub, Split, useTileActivity, Slider, Dialog                   |
| Smart home         | [HomeExample](shared/HomeExample.tsx)             | Change a scene and inspect individual devices                              | TileBoard, BoardButton, Dialog                                    |
| Personal dashboard | [DashboardExample](shared/DashboardExample.tsx)   | Move, resize and pin tiles, undo an edit and save locally                  | applyTileEdit, placeTiles, restoreTileLayout                      |
| Field Notes        | [BlogExample](shared/BlogExample.tsx)             | Search the journal, open a story and save it for later                     | TextField, EmptyState, BackButton                                 |
| Studio Nila        | [PortfolioExample](shared/PortfolioExample.tsx)   | Read a design brief, then close it and return to the project               | Pressable, Dialog                                                 |
| Delivery analytics | [AnalyticsExample](shared/AnalyticsExample.tsx)   | Compare periods and inspect the underlying data table                      | Theme, Button, native SVG and table                               |
| Afterimage         | [FestivalExample](shared/FestivalExample.tsx)     | Save overlapping screenings and return to a poster after resolving a clash | TileCollection, ContentTile, BoardLink, Pivot, ViewTransition     |
| Coast Rail         | [StationExample](shared/StationExample.tsx)       | Switch stations, save a departure and reload the timetable                 | PageHeader, Stack, Text, Pivot, Field, Select                     |
| Departures         | [DeparturesExample](shared/DeparturesExample.tsx) | Filter flights, simulate a failed update and retry                         | LiveTile, useTileActivity                                         |
| Nearfield          | [MusicExample](shared/MusicExample.tsx)           | Browse records and play a synthesized preview                              | Transition, Progress, BackButton                                  |
| Counterform        | [ShopExample](shared/ShopExample.tsx)             | Adjust basket quantities and complete a simulated order                    | TileCollection, ContentTile, QuantityStepper, Dialog              |
| Field Atlas        | [ProjectsExample](shared/ProjectsExample.tsx)     | Create a task, change its stage and undo                                   | List, Field, Select, Progress                                     |
| Pocket Beats       | [BeatExample](shared/BeatExample.tsx)             | Change a pad with Space while a loop plays                                 | BoardButton, TileBoard, Slider                                    |
| Weekend planner    | [PackExample](shared/PackExample.tsx)             | Pack a bag, remove an item and undo                                        | Artwork, Checkbox, Progress, Field                                |
| Focus timer        | [FocusExample](shared/FocusExample.tsx)           | Start one minute, pause, resume and finish                                 | BoardButton, Progress, TextField                                  |
| Start              | [StartExample](shared/start/StartExample.tsx)     | Open Music, return, then open the [phone](shared/phone/PhoneDemo.tsx)      | TileBoard, TileMosaic, FlipArtwork, TileMotion, useTileNavigation |
| Settings           | [SettingsExample](shared/SettingsExample.tsx)     | Enter an invalid email, save, then reset a draft                           | Field, Switch, RadioGroup, Select                                 |
| Inbox              | [InboxExample](shared/InboxExample.tsx)           | Filter mail, compose a message and find it in Sent                         | List, Dialog, TextArea, EmptyState                                |

Changes stay in the current page unless you explicitly save a dashboard layout, a screening or a train to local storage or share a Pocket Beats loop in a URL. Audio starts only on request. The examples send no messages or user data to a server. Start uses the repo's [demo artwork](../public/images/start/README.md). Substitute your own artwork before distributing an adaptation.

## Copy an example

1. Find the example in [catalog.ts](shared/catalog.ts). Copy all listed files and preserve their relative paths. Use a React 19 project with TypeScript and CSS Modules.
2. Build and install the tarball as described in the [starter guide](vite/README.md). Import `@pane-ui/react/styles.css` and `@pane-ui/react/tiles.css` once at the root.
3. Render the named export from the first file. For Start, serve images at `/images/start` and provide routes for external links. See [the plain React host](vite/src/main.tsx).

## For coding agents

The Next site serves `/llms.txt` and `/examples/<id>/source.md`. The latter includes setup, an entry point and all listed files as fenced code. Find all IDs in [the catalog](shared/catalog.ts). Read the [agent guide](../skills/pane-ui/SKILL.md) at `/agent.md` and the generated API manifest at `/api.json`. The endpoints read a fixed allowlist at build time. External imports in shared examples must come from React or public Pane UI exports. The [decision log](../docs/example-decisions.md) explains which concerns belong in the host.

Check changes with `npm run test:package`, `npm --prefix examples/vite run build`, `npm run build` and `LIBRARY_PRODUCTION=1 npm run test:site:browser` from the root. Install the Playwright browsers first.

## Motion in the examples

Compare the fixed toolbar and sliding folders in Mail with its list-to-reader transition. The former uses Pivot and the latter uses ViewTransition. The packing list keeps the input still while the trip changes. Dashboard, Field Atlas and the shop use Reflow to move individual items. See [the decision log](../docs/example-decisions.md) for the checks to repeat when adding another example.
