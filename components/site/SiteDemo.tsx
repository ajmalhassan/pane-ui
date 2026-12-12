"use client";

import dynamic from "next/dynamic";
import type { ExampleId } from "@/examples/shared/catalog";

// Next can include the active example's CSS in the server response when
// dynamic() sees a literal import. Plain React consumers keep React.lazy.
type DemoId = Exclude<ExampleId, "start">;
const examples = {
  airwaves: dynamic(() =>
    import("@/examples/shared/AirwavesExample").then((m) => m.AirwavesExample),
  ),
  shop: dynamic(() =>
    import("@/examples/shared/ShopExample").then((m) => m.ShopExample),
  ),
  projects: dynamic(() =>
    import("@/examples/shared/ProjectsExample").then((m) => m.ProjectsExample),
  ),
  home: dynamic(() =>
    import("@/examples/shared/HomeExample").then((m) => m.HomeExample),
  ),
  portfolio: dynamic(() =>
    import("@/examples/shared/PortfolioExample").then(
      (m) => m.PortfolioExample,
    ),
  ),
  dashboard: dynamic(() =>
    import("@/examples/shared/DashboardExample").then(
      (m) => m.DashboardExample,
    ),
  ),
  blog: dynamic(() =>
    import("@/examples/shared/BlogExample").then((m) => m.BlogExample),
  ),
  analytics: dynamic(() =>
    import("@/examples/shared/AnalyticsExample").then(
      (m) => m.AnalyticsExample,
    ),
  ),
  festival: dynamic(() =>
    import("@/examples/shared/FestivalExample").then((m) => m.FestivalExample),
  ),
  station: dynamic(() =>
    import("@/examples/shared/StationExample").then((m) => m.StationExample),
  ),
  departures: dynamic(() =>
    import("@/examples/shared/DeparturesExample").then(
      (m) => m.DeparturesExample,
    ),
  ),
  music: dynamic(() =>
    import("@/examples/shared/MusicExample").then((m) => m.MusicExample),
  ),
  beats: dynamic(() =>
    import("@/examples/shared/BeatExample").then((m) => m.BeatExample),
  ),
  pack: dynamic(() =>
    import("@/examples/shared/PackExample").then((m) => m.PackExample),
  ),
  focus: dynamic(() =>
    import("@/examples/shared/FocusExample").then((m) => m.FocusExample),
  ),
  settings: dynamic(() =>
    import("@/examples/shared/SettingsExample").then((m) => m.SettingsExample),
  ),
  inbox: dynamic(() =>
    import("@/examples/shared/InboxExample").then((m) => m.InboxExample),
  ),
} satisfies Record<DemoId, React.ComponentType>;

export function SiteDemo({ id }: { id: DemoId }) {
  const Example = examples[id];
  return <Example />;
}
