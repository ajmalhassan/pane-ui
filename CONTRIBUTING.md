# Contributing

Pane UI publishes two public alphas, `@pane-ui/react` for the web and `@pane-ui/react-native` for Android and iOS. Both are MIT licensed. APIs may change before 1.0.

For SDK and launcher work, follow the [cross-SDK guide](docs/cross-sdk.md). It covers clean installs, generated sources, consumer refreshes and paired tests. The [agent instructions](AGENTS.md) link three reusable contributor workflows.

## Report a bug or request a feature

Search [existing issues](https://github.com/ajmalhassan/pane-ui/issues) first, then use the [issue templates](https://github.com/ajmalhassan/pane-ui/issues/new/choose). For bugs, include steps to reproduce, expected and actual behavior, package and React versions, and browser/device details. A small runnable reproduction is helpful; screenshots or recordings are especially useful for motion and layout issues. Include assistive technology and reduced-motion settings when relevant.

Feature requests should describe the use case, proposed behavior, and current workaround. You can also open a blank issue when neither template fits.

## Development

Use Node 24.x (`nvm use`), then:

```sh
npm ci
npm run dev
```

Open `/` for the interactive Start homepage, `/about` for the project introduction, `/docs` for the reference, `/examples` for the gallery, `/phone` for the interactive recreation, and `/library` for the detailed workshop. The original portfolio lives at `/portfolio`; its supporting blog, project and resume routes remain available. `predev` builds the library; after changing package source, run `npm run build:library` again so consumers use the updated distribution.

Nextra 4 renders `content/docs` through the documentation route group. `npm run build` builds the library and Next.js site, then runs `scripts/index-docs.mjs` through `postbuild`. Pagefind indexes only generated docs HTML into ignored `public/_pagefind/`; it excludes legacy portfolio pages. Development does not rebuild this index. Verify search against a fresh production build, and rebuild after docs edits to refresh its results.

For the standalone [Next.js App Router consumer](examples/next/README.md), run `npm run example:next` for a production preview. Run `npm run test:next` separately for a clean installation and browser suite. Keep this server-backed example outside the shared Vite gallery.

Use the [two-tile starters](starters) to test the published npm alphas in isolation. Each folder must run outside this repository with its own lockfile. From the starter directory run `npm ci`, `npm run typecheck` and `npm run build`. Verify both counts after navigating back. Check Android system Back separately.

The [Vite gallery](examples/vite/README.md) uses a local package dependency and shares example source with the site.

## Mobile development

The [Expo setup](examples/expo/README.md) uses independent mobile installs. Run `npm run test:mobile` after changing mobile code or the web theme tokens. Review [device checks](docs/cross-sdk.md#verification) before extending support claims.

## Where code belongs

- `packages/react-native` contains the Android and iOS library.
- `examples/expo` contains its consumer and interaction tests.
- `packages/react/src`: framework-independent library, CSS, and types.
- `app/(site)` and `components/site`: project homepage, gallery, example routes and site presentation.
- `app/(documentation)`, `content/docs`, `components/docs` and `mdx-components.tsx`: Nextra routing, MDX reference and interactive previews.
- `examples/shared/launcher` contains the web launcher and the model shared with Expo. The Android host lives in `examples/expo/modules/pane-home`.
- `examples/shared/phone`: phone recreation, application state and screen content.
- `examples/shared`: the shared example components, their CSS modules and the catalog used by the gallery, Markdown routes and Vite.
- `examples/vite`: independent React consumer, its own manifest and lockfile.
- `app/(legacy)/library`: detailed component and motion workshop.
- `app/(legacy)`: portfolio and supporting routes.
- `components/metro`: existing portfolio-specific components and routing integration.
- `tests/unit/Library*.test.tsx`: component and motion contracts.
- `tests/e2e/library*.spec.ts`: actual browser behavior and geometry.
- `tests/unit/Phone*.test.tsx`, `Example*.test.tsx` and `Docs*.test.tsx`: application and preview interaction contracts.
- `tests/e2e/project-site.spec.ts` and `phone.spec.ts`: site navigation, production search and phone journeys.

Keep React as a peer dependency. Core components must not import Next.js, application content, or application path aliases. CSS must use component-scoped classes and themed variables, without a page-wide reset.

## Add an example

1. Pick a real task and define a successful outcome using the [quality standard](docs/quality-standard.md).
2. Keep the example and styles in `examples/shared`. Use React and public Pane UI imports. Own the demo data, storage and routing in the application. Start with the [screen recipe](skills/pane-ui/SKILL.md#build-the-screen-before-styling-it). Use a single PageHeader at level 2 inside the gallery and inherit the Theme font. Check the first render with JavaScript off and at 320px with enlarged text.
3. Register the entry point and every source file in [catalog.ts](examples/shared/catalog.ts), register the lazy entry in [Vite](examples/shared/Demo.tsx) and [Next](components/site/SiteDemo.tsx) and provide gallery artwork. Check the gallery, Markdown source and standalone Vite route.
4. Add interaction coverage in [start-examples.spec.ts](tests/e2e/start-examples.spec.ts). Check narrow layouts, keyboard use, reduced motion, focus after closing, empty states and recovery. Run the package verifier to catch hidden dependencies.

## Verify changes

```sh
npm run build:library
npm run typecheck
npm run lint
npm run lint:library
npm test
npm run test:package
npm run build
npm run test:bundle
npm run test:library:cross-browser
LIBRARY_PRODUCTION=1 npm run test:site:browser
npm --prefix examples/vite ci
npm --prefix examples/vite run build
npm run test:starter
npm run test:next
```

Install the pinned browser engines with `npx playwright install --with-deps chromium firefox webkit`. The cross-browser command and the site command with `LIBRARY_PRODUCTION=1` run the already-built production app on port 3100, then shut it down. Set `ARTIFACT_BASE_URL` to reuse a running production preview. Do not start development and production servers against the same `.next` directory: the development server rewrites files needed by the production preview. Package verification creates a temporary consumer and installs the packed tarball plus the repository's React versions from npm's cache. Run `npm ci` first to populate that cache.

For visual review, run a preview on port 3101 and `node scripts/capture-library.mjs`; screenshots go to ignored `.superpowers/library-review`. Set `ARTIFACT_BASE_URL` to capture another running server. The capture includes desktop, light, phone widths, and a paused midpoint from the actual browser animation.

See the [support and quality contract](docs/library-support.md) for platform assumptions, explicit automation gaps and manual release gates. Bundle budgets include runtime dependencies, with React externalized; reports go to `quality-results/library-bundles.json`. Inspect growth before changing `scripts/library-budgets.json`.

## Component quality

Define native semantics and the public props before adding states. Test observable behavior: keyboard action, event cancellation, ref ownership, disabled behavior, hydration, and multiple instances. Use timers or animation mocks only where a browser facility is absent, and pair motion tests with browser checks.

A transition must support interruption, cancellation, unmount, reduced-motion changes, and a usable fallback. Completion callbacks must not fire from an obsolete run. Do not use a guessed timeout to coordinate navigation. Document where focus goes in composed flows.

Review text wrapping, 320px containers, light/dark themes, accents, RTL, large text, and forced colors. Automated accessibility checks complement visual and manual assistive-technology testing; they do not replace it.

## Changes and release

Every package release, including alphas, requires a [fresh-agent build and review](docs/fresh-agent.md). Prepare it with `npm run release:prepare-agent`. Keep the evidence private and run `npm run release:check-agent` against the final candidate.

For local distribution, run `npm run build:library` and `npm pack ./packages/react` from the root. Install the resulting `.tgz` by its actual path in a separate React 19 consumer. `npm pack` creates a local archive; neither this workflow nor the Vite starter publishes a registry package.

Keep pull requests focused and explain the behavior they change, with verification evidence. Update the component reference when public props or interaction contracts change. Do not publish automatically: alpha review, naming, licensing, and a support matrix remain release gates.

## Dependency compatibility

Nextra 4.6.1 is pinned with Zod 4.3.6: its Layout removes `children` before validation, which fails under Zod 4.4's stricter missing-key behavior ([upstream issue](https://github.com/shuding/nextra/issues/5036)). Remove the scoped overrides once a released Nextra fix passes production rendering and search checks. The docs framework stays outside the published component package.

Compatible PostCSS, XML parser and brace-expansion patch overrides close transitive advisories without upgrading the application's Next.js major version. Recheck these with `npm audit` when refreshing dependencies; keep the lockfile committed. Nextra's prefixed stylesheet and the CSS nesting plugin let its styles coexist with the legacy workshop's Tailwind 3 pipeline.
