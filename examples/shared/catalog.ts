/** Source allowlist shared by the gallery, starter and Markdown endpoints. */
export const catalog = {
  airwaves: {
    name: "Airwaves",
    title: "tune out for a while.",
    description:
      "Listen to four soundscapes, mix your own layers and set a sleep timer. All sound is generated on your device.",
    uses: "TileHub, Split, Slider, Field, ListItem, Dialog, Web Audio",
    files: [
      "AirwavesExample.tsx",
      "airwaves/Scene.tsx",
      "airwaves/radio.ts",
      "resumeAudio.ts",
    ],
  },
  home: {
    name: "Smart home",
    title: "set the mood.",
    description:
      "Choose a scene, change the temperature and see how much power each room uses in this simulated home.",
    uses: "TileBoard, BoardButton, Button, Dialog, spatial navigation",
    files: ["HomeExample.tsx", "Home.module.css"],
  },
  portfolio: {
    name: "Studio Nila",
    title: "selected work.",
    description:
      "Step inside a design studio. Explore the brief and artwork behind a radio identity, a night bus map and an exhibition guide.",
    uses: "PageHeader, Stack, Text, Pressable, Dialog, Button, SVG",
    files: ["PortfolioExample.tsx", "Portfolio.module.css"],
  },
  dashboard: {
    name: "Personal dashboard",
    title: "arrange your day.",
    description:
      "Pin, resize and reorder tiles. Undo an edit or save your layout on this device.",
    uses: "EditableTileBoard, useTileLayout, ViewTransition, Checkbox",
    files: ["DashboardExample.tsx", "Dashboard.module.css"],
  },
  shop: {
    name: "Counterform",
    title: "the desk shop.",
    description:
      "Browse desk objects, fill a cart and try a simulated checkout. No personal or payment details required.",
    uses: "PageHeader, Stack, Reflow, ViewTransition, Field, Select, TileCollection, ContentTile, BoardButton, QuantityStepper, Button, Dialog, EmptyState",
    files: ["ShopExample.tsx", "Shop.module.css"],
  },
  blog: {
    name: "Field Notes",
    title: "a journal for the curious.",
    description:
      "Find a story, settle in for a short read and save a favorite to return to during this visit.",
    uses: "PageHeader, Stack, Text, Pivot, ViewTransition, Field, TextField, Button, BackButton, EmptyState",
    files: ["BlogExample.tsx", "Blog.module.css"],
  },
  beats: {
    name: "Pocket Beats",
    title: "make a loop.",
    description:
      "Build a beat with four sounds and eight steps. Change the tempo or remix a preset while it plays.",
    uses: "TileBoard, BoardButton, Field, Slider, Web Audio",
    files: ["BeatExample.tsx", "resumeAudio.ts", "Beat.module.css"],
  },

  analytics: {
    name: "Delivery analytics",
    title: "follow the numbers.",
    description:
      "Choose a tile to chart completed deliveries, on-time rates or delays. Compare a week with a month and inspect each data point.",
    uses: "TileBoard, BoardButton, PageHeader, Stack, Text, Reflow, ViewTransition, Theme, Button, accessible SVG charts",
    files: ["AnalyticsExample.tsx", "Analytics.module.css"],
  },
  festival: {
    name: "Afterimage",
    title: "plan a festival weekend.",
    description:
      "Browse 18 fictional films, save screenings on this device and resolve clashes in your schedule.",
    uses: "TileCollection, ContentTile, BoardLink, IconButton, Pivot, ViewTransition, ListItem, MessageBanner, Reflow",
    files: [
      "FestivalExample.tsx",
      "festival/Poster.tsx",
      "festival/programme.ts",
      "festival/festival.module.css",
    ],
  },
  station: {
    name: "Coast Rail",
    title: "catch the next train.",
    description:
      "Switch stations, compare departures and save trains on this device. The timetable uses sample data.",
    uses: "PageHeader, Stack, Text, Pivot, Field, Select, Button, EmptyState",
    files: ["StationExample.tsx", "Station.module.css"],
  },
  departures: {
    name: "Departures",
    title: "find your flight.",
    description:
      "Filter a simulated flight board, follow changes at the gate and recover from a service interruption.",
    uses: "LiveTile, useTileActivity, ProgressDots, Reflow, Stack, Button, Field, TextField",
    files: ["DeparturesExample.tsx", "Departures.module.css"],
  },
  music: {
    name: "Nearfield",
    title: "put on a record.",
    description:
      "Choose an album and listen to original electronic miniatures synthesized in your browser.",
    uses: "PageHeader, Stack, BoardButton, Transition, ViewTransition, BackButton, Progress, Web Audio",
    files: ["MusicExample.tsx", "resumeAudio.ts", "Music.module.css"],
  },
  projects: {
    name: "Field Atlas",
    title: "from idea to print.",
    description:
      "Plan a pocket guide with a project board. Assign a task, move it through production and undo a change.",
    uses: "Field, TextField, Select, List, Progress, Button, Transition, Reflow",
    files: ["ProjectsExample.tsx", "Projects.module.css"],
  },
  pack: {
    name: "Weekend planner",
    title: "pack a little lighter.",
    description:
      "Choose a destination, add what you need and check it off. Undo a removal or switch trips without losing your list.",
    uses: "TileBoard, BoardButton, IconButton, Checkbox, Field, Progress, Reflow, ViewTransition",
    files: ["PackExample.tsx", "Pack.module.css"],
  },
  focus: {
    name: "Focus timer",
    title: "one thing at a time.",
    description:
      "Name a task and pick a timer. Pause, resume or finish a session to add it to your list.",
    uses: "TileBoard, BoardButton, TextField, Progress, Reflow",
    files: ["FocusExample.tsx", "Focus.module.css"],
  },
  start: {
    name: "Start screen",
    title: "build your own Start.",
    description:
      "Hold a tile to rearrange Start, resize a favorite or pin an example. Open a tile and come back the way you came.",
    uses: "EditableTileBoard, useTileLayout, TileMosaic, FlipArtwork, TileMotion, useTileNavigation, Transition",
    files: [
      "start/StartExample.tsx",
      "start/StartSurface.tsx",
      "start/StartTiles.tsx",
      "start/startLayout.ts",
      "catalog.ts",
      "start/StartArtwork.tsx",
      "start/ExampleArt.tsx",
      "start/StartAppViews.tsx",
      "start/Glyph.tsx",
      "start/Mark.tsx",
      "start/start.module.css",
      "phone/PhoneDemo.tsx",
      "phone/StartScreen.tsx",
      "phone/AppScreens.tsx",
      "phone/PhoneIcons.tsx",
      "phone/state.ts",
      "phone/phone.module.css",
    ],
  },
  settings: {
    name: "Settings",
    title: "make it yours.",
    description:
      "Edit your profile, preview a theme and restore your last saved preferences. Try an invalid email to see validation in action.",
    uses: "SectionHeader, Stack, Field, Switch, RadioGroup, Select, MessageBanner",
    files: ["SettingsExample.tsx", "formValidation.ts", "Examples.module.css"],
  },
  inbox: {
    name: "Inbox",
    title: "your people.",
    description:
      "Search your inbox, open a conversation and compose a message. Sent mail stays in this tab.",
    uses: "PageHeader, Pivot, ViewTransition, BackButton, List, Dialog, TextArea, EmptyState, Switch",
    files: ["InboxExample.tsx", "formValidation.ts", "Examples.module.css"],
  },
} as const;
export type ExampleId = keyof typeof catalog;
export const exampleIds = Object.keys(catalog) as ExampleId[];
export function isExample(name: string): name is ExampleId {
  return Object.prototype.hasOwnProperty.call(catalog, name);
}
