# Pane UI

Windows Phone–inspired live tiles, swipeable hubs and page transitions for React and React Native.

[![Try Pane UI in your browser. A tile board with phone, people, messaging, camera and music.](https://pane.ajmalhassan.com/opengraph-image)](https://pane.ajmalhassan.com/phone/launcher)

**[Try the launcher](https://pane.ajmalhassan.com/phone/launcher)** · [React starter](starters/web) · [React Native starter](starters/native) · [Documentation](https://pane.ajmalhassan.com/docs)

Open **People**, swipe from **all** to **together**, then press **Back** and tap **Messaging** as the tiles return. Use the motion controls to slow down the handoff from tile to heading. Explore the launcher source in [React](examples/shared/launcher/LauncherDemo.tsx) or [React Native](examples/expo/Launcher.tsx).

## Build your first two tiles

The [reading tracker](starters) shows the same flow on web, Android and iOS. Run either project with its own lockfile. Both use published npm packages.

| Target       | Install in an existing project            | Starter version                       |
| ------------ | ----------------------------------------- | ------------------------------------- |
| React        | `npm install @pane-ui/react@alpha`        | `@pane-ui/react@0.1.0-alpha.4`        |
| React Native | `npm install @pane-ui/react-native@alpha` | `@pane-ui/react-native@0.1.0-alpha.1` |

**Public alpha · MIT.** APIs may change before 1.0. See the [support notes](https://pane.ajmalhassan.com/docs/accessibility-support), [18 examples](examples/README.md) and [consumer guide for coding agents](skills/pane-ui/SKILL.md).

The [React Native guide](packages/react-native/README.md) covers the first tile, navigation and launcher APIs. The native alpha requires React `^19.3.0` and React Native `^0.88.2`. Try the [Expo launcher](examples/expo/README.md) and [device checklist](examples/expo/README.md#more-journeys).

**Working on Pane UI itself?** Start with the [cross-SDK guide](docs/cross-sdk.md) for setup, paired source files and verification. [AGENTS.md](AGENTS.md) links the contributor skills for SDK changes, launcher screens and motion studies.

## Run the project site

Use Node 24.x:

```sh
nvm use
npm ci
npm run dev
```

Open [the project homepage](http://localhost:3000). The site includes:

| Route                  | What to explore                                                                                        |
| ---------------------- | ------------------------------------------------------------------------------------------------------ |
| `/`                    | Interactive Start homepage with live tiles and app transitions                                         |
| `/about`               | Project introduction, foundations and component showcases                                              |
| `/docs`                | Installation, foundations and component API documentation with interactive previews                    |
| `/examples`            | Example gallery and reusable source                                                                    |
| `/examples/home`       | Smart home · Change a scene and inspect individual devices                                             |
| `/examples/dashboard`  | Personal dashboard · Move, resize and pin tiles, undo an edit and save locally                         |
| `/examples/blog`       | Field Notes · Search the journal, open a story and save it for later                                   |
| `/examples/portfolio`  | Studio Nila · Read a design brief and return to the selected project                                   |
| `/examples/analytics`  | Delivery analytics · Compare periods and inspect the underlying data table                             |
| `/examples/station`    | Coast Rail · Change stations and save departures on this device                                        |
| `/examples/departures` | Departures · Filter flights, simulate a failed update and retry                                        |
| `/examples/music`      | Nearfield · Browse records and play a synthesized preview                                              |
| `/examples/shop`       | Counterform · Adjust basket quantities and complete a simulated order                                  |
| `/examples/projects`   | Field Atlas · Create a task, change its stage and undo                                                 |
| `/examples/start`      | The complete Start launcher, artwork and reversible navigation                                         |
| `/examples/beats`      | A playable Web Audio step sequencer                                                                    |
| `/examples/pack`       | Illustrated packing lists with undo                                                                    |
| `/examples/focus`      | A countdown timer with a session history                                                               |
| `/api.json`            | Generated API manifest with theme defaults, exports and types                                          |
| `/agent.md`            | A coding guide for building boards and editors from the public API                                     |
| `/llms.txt`            | Index of example source and setup guides                                                               |
| `/examples/settings`   | Settings form with validation, theme preview, save and reset                                           |
| `/examples/inbox`      | Search, read state, compose dialog and local Sent messages                                             |
| `/phone/launcher`      | Start, All Apps, 21 destinations including Weather and Shopping list, Classic layout and live artwork  |
| `/phone/sdk`           | Local [Phone SDK](content/docs/phone.mdx) playground with launch speed, nested navigation and controls |
| `/phone`               | Interactive phone recreation with Start, app list, People, Messages, Photos and Settings               |
| `/library`             | Detailed component and motion workshop                                                                 |
| `/portfolio`           | Original portfolio; supporting `/blog`, `/projects/...` and `/resume` routes remain available          |

Try [Pane Home](examples/android-launcher/README.md) with `npm run build:launcher` for a single offline HTML file or `npm run build:android` for the ARM64 Android test APK. Android Home uses the same React Native SDK screen as **All apps → Launcher** in Expo, with a Kotlin module for installed apps and the optional Home role.

The phone is a web demonstration, not an operating-system emulator. Sample messages and preferences stay local to the page session.

### Documentation search and production preview

Nextra 4 provides the MDX documentation shell, navigation, table of contents and code blocks. Search uses Pagefind files generated from the built documentation HTML:

```sh
npm run build
npm run start -- --port 3101
```

Open [the production preview](http://localhost:3101). The `postbuild` script indexes only docs into ignored `public/_pagefind/`. Development does not regenerate the search index: search needs a successful build and may show stale results after editing docs until the next build. Run the full `npm run build` command so its indexing step runs. Do not run development and production servers against the same `.next` directory at the same time.

### Next.js storefront

Run `npm run example:next` to shop [Plum Market](examples/next/README.md) on port 4197. The production preview installs the packed library into a clean project. It includes server-rendered product routes, a saved cart, delivery validation, stock recovery and receipts. Orders are simulated.

### Plain React examples

The [Vite starter](examples/vite/README.md) runs all eighteen examples without Next.js. After the root install:

```sh
npm run build:library
npm --prefix examples/vite ci
npm --prefix examples/vite run dev
```

See the [quality standard](docs/quality-standard.md) and [agent guide](skills/pane-ui/SKILL.md) for the checks to run on each example. Each gallery example serves complete source at `/examples/<id>/source.md`.

The starter consumes the local built package and keeps its own exact dependencies and lockfile. See [example source and reuse notes](examples/README.md).

## Use the library

Install in a React 19 application:

```sh
npm install @pane-ui/react@alpha
```

For local development, you can also build a tarball:

```sh
npm run build:library
npm pack ./packages/react
```

Install the resulting `.tgz` in a separate React 19 application using its actual filesystem path:

```sh
npm install /absolute/path/to/pane-ui-react-0.1.0-alpha.4.tgz
```

Replace the placeholder path and use the filename printed by `npm pack` if the version changes. Packing does not publish anything. No Next.js or Tailwind dependency is required by the library.

```tsx
import { Theme, TileLink, Transition } from "@pane-ui/react";
import "@pane-ui/react/styles.css";

<Theme mode="dark" accent="blue">
  <Transition show={true} preset="turnstile">
    <TileLink href="/hello" label="say hello">
      hello, world.
    </TileLink>
  </Transition>
</Theme>;
```

Read the [component API](packages/react/README.md) and [contributor guide](CONTRIBUTING.md).

## Included

- Scoped light, dark, and system themes with five accents.
- [PageHeader, Stack and Text](content/docs/typography.mdx). Import `@pane-ui/react/styles.css` once. The shared `--wp-font` stack prefers Segoe UI, then Helvetica Neue, Arial and sans-serif.
- TileBoard, BoardButton, BoardLink, spatial keyboard navigation and controlled tile editing.
- Tile, TileLink, RevealTile, LiveTile, and container-based TileGrid.
- Native Pressable with contact-point tilt; Button and labeled IconButton with loading states.
- Composable AppBar, AppBarAction, AppBarLink, and inline AppBarOverflow.
- Interruptible Transition presets: turnstile, slide, continuum, fade.
- Staggered entrances, reduced-motion behavior, native focus/disabled semantics, and typed refs.
- Field, Label, FieldDescription, FieldError, TextField and TextArea with native forms and linked validation.
- Native Checkbox, Switch, and RadioGroup with labels, descriptions, and form reset.
- Select and Slider with Field integration, native options, bounds, steps, and keyboard/touch input.
- Progress, ProgressRing, and persistent MessageBanner with explicit announcement and dismissal ownership.
- Dialog and AlertDialog with native modality, controlled dismissal, focus restoration, and interruptible motion.
- Menu and Popover with Floating UI positioning, native top-layer panels, and distinct keyboard contracts.
- List, ListItem, SectionHeader, and EmptyState with native semantics and separate row/action controls.
- Streaming ProgressDots with a reduced-motion fallback.
- Accessible Pivot tabs, spatial Panorama navigation, and layered group-and-tile TileSequence transitions.

The continuum preset is a depth transition, not a shared-element morph. Pivot, Panorama, and TileSequence are now included. Nested menus, tooltips and router recipes remain future work; the portfolio retains its existing Next-specific panorama and route choreography.

## Feedback

[Report a bug or request a feature](https://github.com/ajmalhassan/pane-ui/issues/new/choose). Include a reproduction, package version, and browser/device details when reporting a bug.

## Verification

```sh
npm test
npm run typecheck
npm run lint
npm run test:package
npm run test:library:browser
npm run build
LIBRARY_PRODUCTION=1 npm run test:site:browser
npm --prefix examples/vite ci
npm --prefix examples/vite run build
npm run test:starter
npm run test:next
```

`test:package` installs the packed distribution into a clean temporary React consumer and server-renders it. Browser tests check tile geometry, touch contact, reduced motion, workshop interactions, and accessibility. The site browser gate uses the production build for docs search and phone journeys; install Playwright Chromium first with `npx playwright install chromium`. Set `ARTIFACT_BASE_URL=http://127.0.0.1:3101` to test an existing production preview instead of starting a managed server.

An independent project; not affiliated with Microsoft. The library code is MIT-licensed and does not bundle proprietary fonts. The website includes third-party reference imagery that is excluded from the MIT license; see [image sources and attribution](public/images/start/README.md).

See [support and release quality](docs/library-support.md) for browser evidence, bundle measurements and the remaining manual release gates.
