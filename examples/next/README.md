# Plum Market

An Instacart-style grocery store in Next.js App Router. Buy a small batch of bread, discover the bakery has one loaf left, and finish checkout without retyping your address. The store uses original illustrations, demo prices and simulated orders.

## Run locally

Use Node 24 from the repository root.

```sh
npm ci
npm run example:next
```

Open [Plum Market](http://127.0.0.1:4197). The [runner](../../scripts/next-consumer.mjs) packs the library, copies only this example into a temporary directory, installs the archive as a normal dependency, generates the illustrations and runs a production build. Restart it to pick up edits. The direct dependencies are pinned. npm resolves transitive versions on each clean install.

For a development copy, build and pack the library at the root. Copy this directory outside the repository, put the resulting archive there as `pane-ui-react.tgz`, and run `npm install` and `npm run dev` in the copy. No source alias, framework plugin or CSS framework is required.

## Try the tiles

Open a grocery by its picture and pin it. The newest pin takes the wide leading position, and Pinned shows the saved set. Use the small plus to change the cart from the shelf. Scroll past the hub to see the cart shortcut. Finish a demo order and return to the market to open the receipt directly from the wide tile.

The hub uses TileBoard for its map. The independently filtered aisles use TileCollection and ContentTile. BoardLink and QuantityStepper are siblings. Each stepper gets the same controlled cart data. The application owns storage, route changes and row removal. Pane owns motion, control states and the tile layouts.

## Shopping plan

| Route                                      | Shopper’s task                                               | What to look for                                                                     |
| ------------------------------------------ | ------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| [Catalogue](app/catalogue.tsx)             | Search 16 products, change aisle and recover an empty result | A shareable query, one active Pivot panel and a separate Add control                 |
| [Product](app/product/%5Bslug%5D/page.tsx) | Check unit price, add two loaves and go back                 | Prebuilt HTML, a single BackLink and the original product in focus                   |
| [Cart](app/shopping.tsx)                   | Reload, adjust quantities or remove the last item            | Compact list, Reflow and keyboard recovery                                           |
| [Checkout](app/checkout/checkout.tsx)      | Enter a sample address, pick a time and review stock         | React Hook Form, native radio focus, loading state and recovery actions              |
| [Server action](app/place.ts)              | Confirm the updated order                                    | Zod validates input, server checks inventory and calculates cents from the catalogue |
| [Orders](app/orders/page.tsx)              | Reopen the receipt after a reload                            | An empty cart and up to 30 receipts saved in this browser                            |

Try [Bakery search](http://127.0.0.1:4197/?q=sour&aisle=Bakery). Add two loaves of Country sourdough. Submit the empty checkout first, then use Alex, 18 Plum St and ZIP 98101. Select Flexible to remove the delivery fee. The server rejects that ZIP. Change it to 97205. Update quantities when only one loaf is available. Confirm the new $6.50 total, then open Orders.

The store sends sample address fields to the local action for validation. Browser storage contains pinned product IDs, product lines and receipts without the name or address. Prices and inventory are fixed for repeatable testing. No accounts, payment, fulfilment or database are involved. Clearing site data clears the receipts. Concurrent edits in different tabs use the last saved snapshot.

## Verify

```sh
npx playwright install chromium firefox webkit
npm run test:next
```

Run the commands at the repository root with the preview stopped, or run `NEXT_CONSUMER_PORT=4198 npm run test:next` for a second clean build. To reuse a running local preview set `NEXT_CONSUMER_URL=http://127.0.0.1:4197`. The [browser tests](../../tests/next/market.spec.ts) cover the shopping journey, keyboard focus, motion, server HTML with JavaScript disabled and error recovery. Chromium additionally runs axe and 320px layout checks at 200% text. Desktop and enlarged-text screenshots are written to `test-results/next/`. Shopping requires JavaScript. See [decision 25](../../docs/example-decisions.md#25--a-nextjs-storefront-from-the-public-package) for the original agent trial.
