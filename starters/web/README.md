# Reading for React

Open fiction, add a page and go back. The tile updates to 33. History stays at 14. Counts live in React state for the current session.

Use Node 24. This folder runs independently with Vite, React and React DOM 19.2.8 and `@pane-ui/react@0.1.0-alpha.4` from npm. From this directory run

```sh
npm ci
npm run dev
```

Open the local link Vite prints. Try the on-screen Back arrow, then open the second tile during the return. With a keyboard, Tab to a tile and press Enter. After Back, focus returns to the tile.

Edit [main.tsx](main.tsx). Each shelf supplies a tile label, a number and a detail view. `TileHub` owns the Back button and `startWave` handles tile departure. The parent holds the counts and current destination. A null destination shows the board.

Run `npm run build` to typecheck and create the static site in `dist`. Use `npm run preview` to check the built version.

[TileHub guide](https://pane.ajmalhassan.com/docs/tile-hub) · [Same example in React Native](../native)
