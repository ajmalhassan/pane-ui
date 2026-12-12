"use client";
import { lazy, Suspense } from "react";
import type { ExampleId } from "./catalog";

type DemoId = Exclude<ExampleId, "start">;
const demos = {
  airwaves: lazy(() =>
    import("./AirwavesExample").then((m) => ({ default: m.AirwavesExample })),
  ),
  shop: lazy(() =>
    import("./ShopExample").then((m) => ({ default: m.ShopExample })),
  ),
  projects: lazy(() =>
    import("./ProjectsExample").then((m) => ({ default: m.ProjectsExample })),
  ),
  home: lazy(() =>
    import("./HomeExample").then((m) => ({ default: m.HomeExample })),
  ),
  portfolio: lazy(() =>
    import("./PortfolioExample").then((m) => ({ default: m.PortfolioExample })),
  ),
  dashboard: lazy(() =>
    import("./DashboardExample").then((m) => ({ default: m.DashboardExample })),
  ),
  blog: lazy(() =>
    import("./BlogExample").then((m) => ({ default: m.BlogExample })),
  ),
  analytics: lazy(() =>
    import("./AnalyticsExample").then((m) => ({ default: m.AnalyticsExample })),
  ),
  festival: lazy(() =>
    import("./FestivalExample").then((m) => ({ default: m.FestivalExample })),
  ),
  station: lazy(() =>
    import("./StationExample").then((m) => ({ default: m.StationExample })),
  ),
  departures: lazy(() =>
    import("./DeparturesExample").then((m) => ({
      default: m.DeparturesExample,
    })),
  ),
  music: lazy(() =>
    import("./MusicExample").then((m) => ({ default: m.MusicExample })),
  ),
  beats: lazy(() =>
    import("./BeatExample").then((m) => ({ default: m.BeatExample })),
  ),
  pack: lazy(() =>
    import("./PackExample").then((m) => ({ default: m.PackExample })),
  ),
  focus: lazy(() =>
    import("./FocusExample").then((m) => ({ default: m.FocusExample })),
  ),
  settings: lazy(() =>
    import("./SettingsExample").then((m) => ({ default: m.SettingsExample })),
  ),
  inbox: lazy(() =>
    import("./InboxExample").then((m) => ({ default: m.InboxExample })),
  ),
} satisfies Record<DemoId, React.ComponentType>;

export function Demo({ id }: { id: DemoId }) {
  const Component = demos[id];
  return (
    <Suspense fallback={<p role="status">Loading example…</p>}>
      <Component />
    </Suspense>
  );
}
