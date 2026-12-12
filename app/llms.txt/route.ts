import { catalog, exampleIds } from "@/examples/shared/catalog";
import { siteUrl } from "@/lib/seo";
export const dynamic = "force-static";
export function GET() {
  return new Response(
    [
      "# Pane UI",
      "> React 19 components for live tiles and spatial navigation. These recipes target this source revision. Build the local package before using PageHeader, Stack, Text or the board APIs. Start with the coding agent guide and themeDefaults in the API manifest.",
      "## Guides",
      "- [Typography and spacing](" + siteUrl + "/docs/typography)",
      "- [API manifest](" + siteUrl + "/api.json)",
      "- [Coding agent guide](" + siteUrl + "/agent.md)",
      "- [Editable layouts](" + siteUrl + "/docs/tile-editor)",
      "- [Setup](" + siteUrl + "/docs/installation)",
      "- [TileHub and Metro screen design](" + siteUrl + "/docs/tile-hub)",
      "- [Tiles and boards](" + siteUrl + "/docs/tiles)",
      "- [Screen changes and layout motion](" + siteUrl + "/docs/transition)",
      "- [QuantityStepper and sibling actions](" +
        siteUrl +
        "/docs/buttons#quantitystepper)",
      "- [Tile transitions](" + siteUrl + "/docs/tile-sequence)",
      "- [Accessibility](" + siteUrl + "/docs/accessibility-support)",
      "- [Next.js App Router storefront, forms and server actions](https://github.com/ajmalhassan/pane-ui/tree/main/examples/next)",
      "## Runnable examples with complete source",
      ...exampleIds.map(
        (id) =>
          "- [" +
          catalog[id].name +
          "](" +
          siteUrl +
          "/examples/" +
          id +
          "/source.md) — " +
          catalog[id].uses,
      ),
    ].join("\n\n") + "\n",
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
}
