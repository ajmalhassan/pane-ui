# Plain React starter

Use Node 24.x. From the repository root run

```sh
npm ci
npm run build:library
npm --prefix examples/vite ci
npm --prefix examples/vite run dev
```

Open the URL Vite prints. Choose an example. These links assume port 5173. The Examples tile inside Start returns to the local starter. Docs and About link to the project site.

- [Airwaves](http://127.0.0.1:5173/?example=airwaves)
- [Smart home](http://127.0.0.1:5173/?example=home)
- [Personal dashboard](http://127.0.0.1:5173/?example=dashboard)
- [Field Notes](http://127.0.0.1:5173/?example=blog)
- [Studio Nila](http://127.0.0.1:5173/?example=portfolio)
- [Delivery analytics](http://127.0.0.1:5173/?example=analytics)
- [Afterimage](http://127.0.0.1:5173/?example=festival)
- [Coast Rail](http://127.0.0.1:5173/?example=station)
- [Departures](http://127.0.0.1:5173/?example=departures)
- [Nearfield](http://127.0.0.1:5173/?example=music)
- [Counterform](http://127.0.0.1:5173/?example=shop)
- [Field Atlas](http://127.0.0.1:5173/?example=projects)
- [Pocket Beats](http://127.0.0.1:5173/?example=beats)
- [Weekend planner](http://127.0.0.1:5173/?example=pack)
- [Focus timer](http://127.0.0.1:5173/?example=focus)
- [Start](http://127.0.0.1:5173/?example=start)
- [Settings](http://127.0.0.1:5173/?example=settings)
- [Inbox](http://127.0.0.1:5173/?example=inbox)

The starter shares the [gallery components](../shared) and uses `file:../../packages/react`. Rebuild the library after editing its source. Vite deduplicates React across the linked package. The standalone browser checks use the root Playwright Chromium installation and start their own preview on port 4179. From the repository root run

```sh
npm --prefix examples/vite run build
npm run test:starter
npm --prefix examples/vite run preview
```

## Outside this checkout

Run `npm pack ./packages/react` from the root, then install the resulting tarball in your React 19 project. Use the local package for the board APIs until the next alpha. Copy the [shared example files](../README.md) and import both public stylesheets as in [main.tsx](src/main.tsx).

For Start, the repository uses a relative symlink from `examples/vite/public/images/start` to `public/images/start`. If your checkout does not support symlinks, serve the [artwork directory](../../public/images/start/README.md) at `/images/start`. Replace third-party media before redistributing the demo. No artwork ships in the React package.
