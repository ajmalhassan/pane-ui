# Bike lockers · 0.1.0-alpha.2

A fresh agent received the [brief and candidate identity](../0.1.0-alpha.2.json) and a blank Vite consumer with the installed archive and public guides. The first TypeScript and production build passed. I inspected the [React source](main.tsx.txt), [styles](Lockers.module.css.txt) and [HTML](index.html.txt). The app uses public package exports, a custom bicycle SVG and CSS Modules. The tiles show locker number, availability and bike size. Choosing an open locker reveals its exact location and capacity. The disabled states identify occupied lockers and the current booking.

The offline handoff contains MDX files and the agent guide. The agent looked for the hosted example index and Station source locally. It completed the task using the supplied guides, API manifest and type declarations without a workaround. No blocking library gap surfaced.

## Reproduce the review

Run `npm run release:prepare-agent` at the candidate revision. In the generated consumer, copy the three text snapshots to `src/main.tsx`, `src/Lockers.module.css` and `index.html` respectively. Run `npm run build` and `npm run preview -- --port 4199 --strictPort`. From the repository root run `node docs/agent-reviews/0.1.0-alpha.2/review.cjs` with Chromium installed for Playwright.

The [review script](review.cjs) uses the keyboard to open A02, interrupt the dialog with Escape and check focus return. Reserving A02 triggers a conflict. Recovery moves focus to A01. Confirm A01, cancel a change, switch to B01 and verify that A01 is open again. Reload restores the initial availability. The browser reported no console or page errors. With motion enabled the dialog reversed from the sampled frame. With reduced motion it had no scale animation.

| Chromium viewport                   | Board                             | Conflict                                | Confirmation              |
| ----------------------------------- | --------------------------------- | --------------------------------------- | ------------------------- |
| 1280px                              | [Three columns](1280-1-board.png) | [Recovery](1280-1-conflict.png)         | [B01](1280-1-booking.png) |
| 320px, reduced motion               | [Two columns](320-1-board.png)    | [Recovery](320-1-conflict.png)          | [B01](320-1-booking.png)  |
| 320px, doubled text, reduced motion | [Single column](320-2-board.png)  | [Scrollable dialog](320-2-conflict.png) | [B01](320-2-booking.png)  |

All nine states fit the viewport width and returned zero violations for the tested axe rules. At doubled text the dialog scrolls vertically. Keyboard navigation reaches the recovery action. Physical-device and screen-reader verification remain separate.
