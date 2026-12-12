import { catalog, exampleIds } from "@/examples/shared/catalog";
import { siteUrl } from "@/lib/seo";
export const dynamic = "force-static";
export function GET() {
  return new Response(
    [
      "# Pane UI",
      "> React 19 components for live tiles and spatial navigation. These recipes target this source revision. Build the local package before using the board APIs.",
      "## Guides",
      "- [API manifest](" + siteUrl + "/api.json)",
      "- [Coding agent guide](" + siteUrl + "/agent.md)",
      "- [Editable layouts](" + siteUrl + "/docs/tile-editor)",
      "- [Setup](" + siteUrl + "/docs/installation)",
      "- [Tiles and boards](" + siteUrl + "/docs/tiles)",
      "- [Transitions](" + siteUrl + "/docs/tile-sequence)",
      "- [Accessibility](" + siteUrl + "/docs/accessibility-support)",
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
