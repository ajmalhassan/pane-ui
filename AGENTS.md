# Working on Pane UI

Pane UI provides a React web SDK and a React Native SDK for Android and iOS. The launcher exercises both. Begin with the user's interaction, including how it ends, and identify the layer responsible before editing.

## Choose a workflow

| Task                                                                | Read first                                                           |
| ------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Add or change a component, token, icon, interaction or public API   | [SDK change](.agents/skills/pane-sdk-change/SKILL.md)                |
| Work on Start, All Apps, an app screen, persistence or Android Home | [Launcher screen](.agents/skills/pane-launcher-screen/SKILL.md)      |
| Match a recording, fix a transition or investigate a frame gap      | [Motion study](.agents/skills/pane-motion-study/SKILL.md)            |
| Build an app with the published web package                         | [Web consumer skill](skills/pane-ui/SKILL.md), served at `/agent.md` |

Follow the links directly if your client lacks skill discovery. For a new app, start with the [Shopping list walkthrough](docs/cross-sdk.md#adding-a-launcher-app). The [cross-SDK guide](docs/cross-sdk.md) has setup, file pairs, worked examples and checks. See [CONTRIBUTING.md](CONTRIBUTING.md) for the website, standalone examples and release checks.

## Keep the SDKs consistent

- Put portable rules in `packages/react/src`. The [native generator](packages/react-native/scripts/shared.mjs) lists which TypeScript modules are copied and which CSS tokens are read. Edit the sources. Generated native modules, Expo assets, native prebuild directories and package output are disposable.
- Keep DOM, keyboard and CSS in React, and accessibility actions, native gestures and Animated in React Native. Keep both libraries independent of Next, Expo, app routes and sample data. Consumers import public package entry points.
- Use [the launcher model](examples/shared/launcher/model.ts) for demo records and route policy. Pair [web](examples/shared/launcher/LauncherDemo.tsx) and [native](examples/expo/Launcher.tsx) screens. Android device services belong behind [HomeHost](examples/expo/HomeHost.ts). Keep device-only behavior scoped to its host.
- Reuse the phone frame, screen, command bar and motion roles. Preserve the selected item, scroll, drafts and focus on Back. Check Home and interruption separately. Keep reduced motion functional and inactive layers inert.

## Verify the actual consumer

Use Node 24 from `.nvmrc`. Run commands at the repo root. [Install each dependency tree](docs/cross-sdk.md#clean-setup) once. Rebuild the web package after edits with `npm run build:library`. Refresh Expo with `node scripts/verify-mobile.mjs --install-only` before focused native checks.

For shared changes run `npm run build:library`, `npm run typecheck`, `npm test` and `npm run test:mobile`. Add a regression at the shared rule and exercise each affected renderer. For UI work include a browser or device check of the complete interaction. Report what ran, what remains unverified and any intended platform differences. Keep public docs focused on usage, API contracts and reproducible checks. Store working plans, decision logs and agent reviews privately under ignored `.superpowers/`. Keep captures, APKs and local signing material out of commits.

## HTML artifact preference

Default to dark mode for HTML artifacts across all projects, including standalone reports, visualizations and planning pages. The initial screen appearance must be dark even when the operating system prefers light mode. Keep text, controls and focus states readable. Print layouts may use a readable light palette. Follow an explicit task-specific request for another theme when given.
