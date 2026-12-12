import type { EditableTile } from "@pane-ui/react";
import { catalog, exampleIds, type ExampleId } from "../catalog";
import type { Glyph } from "./Glyph";
export type StartApp = "people" | "components" | "photos" | "phone" | "music";
export const appNames: Record<StartApp, string> = {
  people: "people",
  components: "components",
  photos: "photos",
  phone: "my first phone",
  music: "music",
};
const small = { columns: 1, rows: 1 };
const square = { columns: 2, rows: 2 };
const wide = { columns: 4, rows: 2 };
const sizes = [square, small, wide];
const landscape = [wide, square, small];
const shortcuts = [small, square, wide];
type Icon = Parameters<typeof Glyph>[0]["name"];
export interface StartTile extends EditableTile {
  app?: StartApp;
  example?: ExampleId;
  path?: string;
  icon?: Icon;
}
const defaults: StartTile[] = [
  { id: "people", app: "people", label: appNames.people, sizes },
  { id: "photos", app: "photos", label: appNames.photos, sizes: landscape },
  {
    id: "motion",
    label: "Motion",
    path: "motion",
    icon: "motion",
    sizes: shortcuts,
  },
  { id: "music", app: "music", label: "music", sizes: landscape },
  {
    id: "theme",
    label: "Themes",
    path: "theme",
    icon: "palette",
    sizes: shortcuts,
  },
  {
    id: "buttons",
    label: "Buttons",
    path: "buttons",
    icon: "buttons",
    sizes: shortcuts,
  },
  {
    id: "accessibility",
    label: "Accessibility",
    path: "accessibility-support",
    icon: "accessibility",
    sizes: shortcuts,
  },
  { id: "docs", label: "docs", path: "installation", sizes: landscape },
  { id: "components", label: appNames.components, app: "components", sizes },
  { id: "examples", label: "examples", sizes },
  { id: "phone", label: appNames.phone, app: "phone", sizes: landscape },
];
export const startTiles: StartTile[] = [
  ...defaults,
  ...exampleIds
    .filter((id) => id !== "start")
    .map((example) => ({
      id: "example-" + example,
      example,
      label: catalog[example].name,
      sizes,
    })),
];
export const originalStart = defaults.map(({ id, sizes }) => ({
  id,
  span: sizes[0],
}));
export const startKey = "pane-ui-start-v1";

export function observeStart(update: () => void) {
  const storage = (event: StorageEvent) => {
    if (event.key === startKey || event.key === null) update();
  };
  const show = (event: PageTransitionEvent) => {
    if (event.persisted) update();
  };
  window.addEventListener("storage", storage);
  window.addEventListener("pageshow", show);
  return () => {
    window.removeEventListener("storage", storage);
    window.removeEventListener("pageshow", show);
  };
}
