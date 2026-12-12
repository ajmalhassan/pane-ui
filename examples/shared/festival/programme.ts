export const days = ["friday", "saturday", "sunday"];
export const dates = ["Friday 18 June", "Saturday 19 June", "Sunday 20 June"];

const films = [
  [
    "Sun Ferry",
    "Drama",
    "Lia Fenn",
    "A daughter takes over the last commuter ferry of the summer. On her first crossing a passenger asks for a stop at an island that disappeared twenty years ago.",
  ],
  [
    "The Listening Room",
    "Mystery",
    "Nico Bram",
    "A night porter discovers a network of wires behind a hotel mirror. Each room carries a different conversation, and every voice is his own.",
  ],
  [
    "Glass Hour",
    "Animation",
    "Sima Tane",
    "For one hour a year the apartment towers of a desert city turn transparent. Two neighbours have forty floors and sixty minutes to find each other.",
  ],
  [
    "Low Orbit",
    "Science fiction",
    "Lin Vieira",
    "A teenager commandeers a weather satellite to find a missing dog. Half a continent away, a lonely flight engineer decides to help.",
  ],
  [
    "Blue Shift",
    "Documentary",
    "Anouk Pace",
    "The lights never go out in the municipal swimming pool. Three night swimmers share a lane and the small rituals that get them through a changing winter.",
  ],
  [
    "Paper Peaks",
    "Comedy",
    "Ari Malik",
    "A failed travel agent starts forging evidence of an expedition to the mountains. A sudden invitation to lead the next trip gives him a week to learn to climb.",
  ],
  [
    "Second Window",
    "Thriller",
    "Timo Vela",
    "A window cleaner spots herself in the office tower across the street. Her double is waving a warning.",
  ],
  [
    "Soft Landing",
    "Comedy",
    "Maud Sera",
    "A brass band welcomes astronauts back to a remote landing site. When the capsule misses its mark, they load a tuba onto a bicycle and set off in pursuit.",
  ],
  [
    "Sound Check",
    "Documentary",
    "Dina Campo",
    "A year inside a family repair shop where the radios are older than the mechanics. A box of unclaimed tapes turns into an unlikely local archive.",
  ],
  [
    "Folding Range",
    "Animation",
    "Erin Ott",
    "A cartographer changes a landscape by folding a map. Bringing two villages closer together has unexpected consequences for a migrating flock.",
  ],
  [
    "The Last Buoy",
    "Drama",
    "Kai Hsu",
    "Two retired divers are hired to pull the final marker from an abandoned harbour. The tide gives them just long enough to settle an old debt.",
  ],
  [
    "Tidal Clock",
    "Romance",
    "Sol Bell",
    "The same pair of strangers swim at opposite ends of the day. An early tide brings them together in this love story told entirely at the waterline.",
  ],
  [
    "Peak Season",
    "Drama",
    "Jo Berit",
    "A ski instructor spends her first summer on the mountain. When an avalanche uncovers a lost camera she sets out to finish its final roll.",
  ],
  [
    "The Crossing",
    "Animation",
    "Pia Noori",
    "Each evening a tiny tugboat helps guide the sun below the horizon. One night its engine stops. A harbour full of fishing boats comes to the rescue.",
  ],
  [
    "Still Life at Six",
    "Documentary",
    "Fin Sen",
    "A single camera watches a city block wake up every day for a year. From changing curtains to shifting shadows, the smallest details get the biggest laughs.",
  ],
  [
    "In the Deep End",
    "Comedy",
    "Tess Peña",
    "A synchronised swimming team loses its pool on the eve of the regional finals. The local aquarium offers its biggest tank, with one condition.",
  ],
  [
    "Echo Line",
    "Musical",
    "Jude Mai",
    "A telephone operator connects callers by singing to them. When her switchboard goes silent, the city answers with a chorus of its own.",
  ],
  [
    "Small Satellites",
    "Science fiction",
    "Ren Yaro",
    "Two sisters build a pocket-sized moon in a garden shed. Their invention starts to attract objects that have been missing from the neighbourhood for years.",
  ],
] as const;

const starts = [
  [960, 990, 1080, 1125, 1230, 1260],
  [660, 690, 840, 900, 1110, 1140],
  [630, 675, 810, 840, 990, 1050],
];

export const programme = films.map(([title, genre, director, synopsis], i) => {
  const day = Math.floor(i / 6);
  const start = starts[day][i % 6];
  const runtime = [
    104, 83, 98, 86, 92, 107, 95, 105, 87, 76, 112, 95, 90, 78, 84, 101, 92,
    108,
  ][i];
  return {
    id: title.toLowerCase().replaceAll(" ", "-"),
    day,
    title,
    genre,
    director,
    synopsis,
    start,
    runtime,
    end: start + runtime,
    venue: i % 2 ? "Studio" : "Grand Hall",
    art: i,
  };
});

export type Film = (typeof programme)[number];
const time = (m: number) =>
  [Math.floor(m / 60), m % 60].map((n) => String(n).padStart(2, "0")).join(":");
export const when = (film: Film) => time(film.start) + "–" + time(film.end);
export const clashes = (film: Film, plan: Film[]) =>
  plan.filter(
    (other) =>
      film.day === other.day &&
      film !== other &&
      film.start < other.end &&
      other.start < film.end,
  );
