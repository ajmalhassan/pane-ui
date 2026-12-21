# Fresh-agent release check

Run this review for **every candidate of @pane-ui/react**, including alphas and patches. The goal is to see what an independent author can build using the same materials a consumer receives.

## Prepare the handoff

Set the intended package version, finish the public docs and start from a clean checkout with Node 24. From the repository root run

```sh
npm ci
npm run release:prepare-agent
```

For a blank Next.js App Router project, use `npm run release:prepare-agent -- next` instead. The Next.js project includes React Hook Form and Zod. Its layout and empty page contain no storefront code. Check server markup, client navigation and form focus. The [Plum Market regression suite](../examples/next/README.md) runs separately and cannot replace a new review.

The default command packs the library, installs the tarball into a blank React 19 and TypeScript project in a temporary directory, and checks that Vite builds. It prints the project directory and a separate review draft. Keep the draft with the reviewer. Only give the agent the consumer directory, including its installed package, public guides and manifest. A directory alone does not enforce isolation. Use a new session with no inherited discussion and restrict its workspace to that directory.

Choose a task different from the last review. Specify the outcome, who needs it, and one realistic complication. Leave visual design, motion and API choices to the agent. A possible brief is

> Build a seat reservation app for a small theatre. Let a visitor choose adjacent seats, recover when one becomes unavailable, and change a confirmed reservation. Use the installed public package and supplied docs. Run the app and report anything that was hard to discover or required a workaround.

## Review the first attempt

Save the first working source before suggesting fixes. Attach the brief, agent identity, reviewer, outcome and durable evidence links to the draft. Record failed attempts too. Check each item against the [quality standard](quality-standard.md).

- **Isolated consumer** — Inspect imports, styles and dependencies. Reject private selectors, workspace imports, copied gallery code and undocumented package requirements.
- **Production build** — Type check and build the agent's finished app with `npm run build`. Open the preview and check console errors.
- **Complete journey** — Finish the task, trigger the complication and recover. Check empty states and repeat actions.
- **Visuals and reflow** — Compare desktop and 320px screenshots, then double the text size. Verify theme typography, spacing, labels, badges and adjacent controls. For each prominent tile record its useful state, the event that changes it and the precise destination or action it opens. Check for app-made substitutes for public controls.
- **Motion and focus** — Inspect both directions, reverse mid-transition, return from a scrolled detail and repeat with reduced motion. Check for flicker and lost focus.
- **Accessibility** — Complete the task by keyboard. Check meaningful names, focus visibility, status updates, contrast and automated scan results.
- **Blockers resolved** — Fix reusable failures in the package or docs, add regression tests and rerun the original app. Repeat the fresh review for changed release inputs.

## Verify the candidate

Mark checks true only after review. Save the completed draft as `.superpowers/agent-reviews/<version>.json` locally. Keep the review and its evidence in private storage outside the temporary project. Before tagging, supply the same JSON as the repository Actions secret `PANE_RELEASE_REVIEW`. The release check reads this variable first and falls back to the ignored local file. Run

```sh
npm run release:check-agent
```

The check compares the npm tarball integrity, package name, version and public guide hash. It rejects incomplete records. The reviewer owns the truth of the evidence. The package's directory publish hook and CI for tags beginning with `v` or `@pane-ui/react@` run this check. Run it explicitly before distributing a prebuilt archive, which can bypass lifecycle scripts. Ordinary development builds remain available throughout review.

This check neither publishes a package nor certifies the [manual device and screen-reader checks](library-support.md#manual-release-gates--not-yet-completed).
