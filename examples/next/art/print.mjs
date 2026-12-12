// Small print shop for the illustrated catalogue. Regenerate with node art/print.mjs
import { writeFileSync, mkdirSync } from "node:fs";
mkdirSync("public", { recursive: true });
let seed = 129;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rep = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const g = (x, y, r, s, body) =>
  `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${body}</g>`;
const path = (d, f = "none", stroke = "none", width = 1) =>
  `<path d="${d}" fill="${f}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round"/>`;
const e = (x, y, rx, ry, c) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>`;
const rect = (x, y, w, h, c, r = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${r}"/>`;
const txt = (s, y, z, c) =>
  `<text x="0" y="${y}" text-anchor="middle" font-weight="bold" fill="${c}" font-family="Georgia,serif" font-size="${z}">${s}</text>`;
const save = (name, body, w = 320, h = 220) =>
  writeFileSync(
    "public/" + name + ".svg",
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><defs>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".69" numOctaves="3" stitchTiles="stitch" result="grain"/><feComposite in="grain" in2="SourceGraphic" operator="in" result="mask"/><feComponentTransfer in="mask" result="soft"><feFuncA type="linear" slope=".25"/></feComponentTransfer><feBlend in="SourceGraphic" in2="soft" mode="soft-light"/></filter>
</defs><g filter="url(#grain)">${body}</g></svg>`,
  );
const green = "#16553b",
  lime = "#97ca4d",
  teal = "#2b8056",
  ink = "#321c48",
  cream = "#fff6d8";
const leaf = (x, y, r, s = 1, col = green, vein = lime) =>
  g(
    x,
    y,
    r,
    s,
    path("M0 0Q20 -62 93 -29Q58 18 0 0Z", col) +
      path(
        "M0 0Q49 -29 85 -28 M26 -12L35 -27 M46 -19L67 -15",
        "none",
        vein,
        1.7,
      ),
  );
const fruit = (
  x,
  y,
  r,
  s,
  c = "#ff9415",
  d = "#ed521a",
  h = "#ffd459",
  dot = "#da4a15",
) =>
  g(
    x,
    y,
    r,
    s,
    e(0, 0, 61, 61, d) +
      e(-5, -5, 56, 56, c) +
      path("M-43 -22 Q-35 -43 -10 -47", "none", h, 5) +
      rep(34, (i) => {
        let a = rand() * 6.28,
          t = rand() * 34 + 18;
        return e(t * Math.sin(a), t * Math.cos(a), 1.1, 1.25, i % 3 ? dot : h);
      }) +
      path("M-7 -54L0 -50L6 -56L2 -55L4 -64L-1 -55L-9 -61Z", green),
  );
const slice = (x, y, r, s, c = "#ff8241", d = "#ef551f") =>
  g(
    x,
    y,
    r,
    s,
    e(0, 4, 57, 57, d) +
      e(0, 0, 56, 56, cream) +
      rep(10, (i) =>
        g(
          0,
          0,
          i * 36,
          1,
          path(
            "M-12 -46Q-14 -43 -2 -7Q1 -3 3 -9L14 -44Q13 -50 -12 -46Z",
            i % 3 ? c : d,
          ) +
            path("M-6 -37L-4 -29M6 -39L4 -34M1 -26V-18", "none", "#ffddab", 2),
        ),
      ),
  );
const star = (x, y, s, c = cream) =>
  g(x, y, 0, s, path("M0 -20Q2 -2 15 0Q2 2 0 20Q-2 2 -15 0Q-2 -2 0 -20", c));
const product = (name, art) =>
  save(name, e(161, 183, 95, 8, "#451d4728") + art);
product(
  "oranges",
  fruit(133, 115, -20, 1.17) +
    leaf(110, 57, -6, 1.1) +
    leaf(110, 57, 182, 0.66, teal) +
    slice(203, 133, 15, 0.9),
);
product(
  "lemon",
  fruit(135, 112, -28, 1.12, "#ffde25", "#fca71b", cream, "#ffa015") +
    leaf(106, 62, -9, 1.06) +
    slice(201, 133, 11, 0.93, "#ffdf32", "#ffc71a"),
);
product(
  "plums",
  fruit(128, 118, -21, 1.08, "#803680", "#51265d", "#dc83bb", "#62256d") +
    leaf(106, 61, 1) +
    fruit(200, 134, 18, 0.86, "#9c3872", "#691f62", "#e992bb", "#732555") +
    leaf(214, 90, -17, 0.6, teal),
);
const avo = (x, y, r, s, whole) =>
  g(
    x,
    y,
    r,
    s,
    path(
      "M-35 -42C-30 -90 24 -94 35 -40C42 -12 72 10 55 49C40 83 -26 90 -49 53C-75 16 -40 -5 -35 -42",
      green,
    ) +
      (!whole
        ? path(
            "M-28 -39C-22 -80 22 -84 29 -37C39 0 63 15 47 46C28 78 -20 80 -41 49C-63 16 -32 -4 -28 -39",
            lime,
          ) +
          path(
            "M-18 -34C-14 -69 14 -70 19 -32C24 -1 54 19 38 45C23 70 -14 72 -33 47C-50 20 -21 -6 -18 -34",
            "#ebee85",
          ) +
          e(3, 27, 30, 32, "#81311a") +
          e(-2, 22, 25, 26, "#b85120") +
          e(-9, 14, 9, 7, "#ed9554")
        : rep(62, (i) =>
            e(rand() * 58 - 29, rand() * 100 - 48, 2, 2.4, i % 3 ? teal : lime),
          )),
  );
product("avocado", avo(129, 105, -23, 1, true) + avo(193, 110, 22, 1, false));
const tomato = (x, y, r, s) =>
  g(
    x,
    y,
    r,
    s,
    fruit(0, 0, 0, 1, "#fa4323", "#c92223", "#ffaf63", "#ea2d1c") +
      path(
        "M-44 -37L-4 -43L-20 -61L5 -47L24 -68L15 -44L46 -41L12 -37L1 -17L-4 -35Z",
        green,
      ),
  );
product(
  "tomatoes",
  tomato(138, 82, -12, 0.78) +
    tomato(110, 137, -14, 0.79) +
    tomato(199, 125, 11, 0.99) +
    path("M94 111Q116 82 168 49T202 45L218 89", "none", teal, 6),
);
const bread = (x, y, r, w, h) =>
  g(
    x,
    y,
    r,
    1,
    e(0, 0, w, h, "#9e3f1c") +
      e(-3, -7, w - 3, h - 5, "#cd6227") +
      e(-6, -13, w - 9, h - 13, "#ed923b") +
      rep(4, (i) =>
        g(
          (i - 1.5) * w * 0.39,
          -8,
          14,
          1,
          path(
            `M0 -${h * 0.73}Q-${h * 0.45} 0 0 ${h * 0.56}Q-4 0 0 -${h * 0.73}`,
            "#813920",
          ) +
            path(
              `M0 -${h * 0.73}Q-${h * 0.33} 0 0 ${h * 0.56}Q8 -5 0 -${h * 0.73}`,
              "#ffdc91",
            ),
        ),
      ) +
      rep(74, () => {
        const a = rand() * 6.28,
          t = rand() * 0.78;
        return e(t * w * Math.sin(a), t * h * Math.cos(a) - 10, 1.6, 1, cream);
      }),
  );
product("sourdough", bread(159, 117, -13, 100, 70));
product(
  "baguette",
  bread(143, 101, -38, 109, 31) + bread(188, 116, -38, 105, 30),
);
const biscuit = (x, y, r, s, cookie) =>
  g(
    x,
    y,
    r,
    s,
    e(0, 5, 58, 57, "#a64b22") +
      e(0, 0, 57, 56, "#ce6f23") +
      e(-1, -3, 55, 51, "#f1aa4c") +
      (cookie ? "" : e(1, 1, 18, 18, "#98401e") + e(1, 4, 15, 14, "#f6dbb2")) +
      rep(cookie ? 15 : 85, (i) => {
        const a = rand() * 6.28,
          t = cookie ? rand() * 46 : rand() * 28 + 22;
        return g(
          Math.cos(a) * t,
          Math.sin(a) * t - 4,
          rand() * 180,
          1,
          cookie ? rect(-5, -5, 10, 10, "#612b1d", 3) : e(0, 0, 1.4, 3, cream),
        );
      }),
  );
product(
  "bagels",
  biscuit(121, 104, 15, 1.17, false) + biscuit(204, 127, 0, 0.97, false),
);
product(
  "cookies",
  biscuit(154, 82, -1, 0.91, true) +
    biscuit(113, 132, 16, 0.88, true) +
    biscuit(207, 128, -38, 0.95, true),
);
const flower =
  rep(8, (i) => g(0, 0, i * 45, 1, e(0, -14, 8, 12, cream))) +
  e(0, 0, 9, 9, "#ffbd19");
const blue = "#2159ab";
product(
  "milk",
  g(
    161,
    108,
    7,
    1,
    path("M-55 -40L-36 -70H42L28 -40V75H-55Z", "#fff5dc") +
      path("M28 -40L42 -70L62 -45V67L28 75Z", "#73a5e7") +
      path("M-55 -40L-36 -70H42L28 -40Z", "#4986d2") +
      rect(-36, -84, 78, 14, blue) +
      rect(-55, 9, 83, 66, blue) +
      g(-14, -9, 0, 1, txt("Milk", 0, 29, blue)) +
      g(-14, 41, 0, 1, flower) +
      e(-16, -56, 16, 8, cream),
  ),
);
const egg = (x, y, r, s) =>
  g(
    x,
    y,
    r,
    s,
    path("M-37 7C-34 -58 30 -75 39 5C45 63 -42 64 -37 7", "#b25f37") +
      e(-4, -3, 33, 42, "#db8651") +
      e(-15, -17, 11, 18, "#f4b980"),
  );
product(
  "eggs",
  egg(133, 85, -9, 1) +
    egg(201, 90, 22, 0.95) +
    egg(104, 133, -30, 1) +
    egg(187, 137, 46, 1),
);
product(
  "oil",
  g(
    145,
    108,
    -10,
    1,
    rect(-17, -81, 34, 90, green) +
      rect(-18, -85, 36, 24, "#ba761e") +
      rect(-42, -29, 84, 110, green, 16) +
      rect(-29, -19, 7, 86, teal, 3) +
      rect(-42, -1, 84, 61, cream) +
      txt("Oro", 27, 28, green) +
      txt("OLIVE OIL", 45, 9, green),
  ) +
    leaf(181, 165, -36, 0.95) +
    leaf(181, 165, 12, 0.7, teal) +
    e(195, 164, 17, 13, green) +
    e(219, 174, 17, 11, ink),
);
product(
  "butter",
  g(
    160,
    116,
    -6,
    1,
    path("M-90 -28L-50 -55H98L59 -28Z", "#fff5c7") +
      rect(-90, -28, 149, 84, "#ffbe2c") +
      path("M59 -28L98 -55V25L59 56Z", "#eb8420") +
      g(
        -15,
        0,
        0,
        1,
        txt("Butter", 19, 40, blue) + txt("SEA SALT", 39, 10, blue),
      ),
  ),
);
product(
  "jam",
  g(
    160,
    110,
    9,
    1,
    rect(-60, -54, 120, 126, "#671440", 24) +
      rect(-49, -56, 8, 114, "#be3869", 4) +
      rect(-55, -72, 110, 25, "#357f4e", 6) +
      rect(-60, -25, 120, 75, cream) +
      txt("Plum", 7, 32, ink) +
      txt("PRESERVES", 28, 10, ink),
  ),
);
product(
  "yogurt",
  g(
    162,
    113,
    -8,
    1,
    path("M-70 -50H70L55 64H-55Z", "#fff8e4") +
      path("M-60 24H60L55 64H-55Z", blue) +
      rect(-74, -66, 148, 23, blue, 6) +
      txt("Greek", 2, 34, blue) +
      txt("YOGURT", 16, 10, blue) +
      g(0, 43, 0, 0.63, flower),
  ),
);
product(
  "coffee",
  g(
    161,
    110,
    -9,
    1,
    path("M-61 -76H49L66 62L46 77H-63Z", ink) +
      rect(-63, -78, 112, 155, "#743579") +
      rect(-63, -65, 112, 4, ink) +
      g(
        -7,
        0,
        0,
        1,
        e(0, -11, 39, 39, "#f59a42") +
          path("M-40 0Q-23 -24 39 -3V27H-40Z", ink) +
          txt("Roast", 50, 26, cream) +
          star(4, -20, 0.8),
      ),
  ),
);
save(
  "plum",
  e(25, 34, 21, 21, "#bc96ff") +
    path("M25 15Q29 0 48 4Q42 16 25 15Z", "#b9ef8b") +
    path("M25 15Q25 8 19 5", "none", "#fff1dd", 3) +
    star(16, 30, 0.52),
  54,
  57,
);
const grove = rep(18, (i) =>
  g(
    i * 36,
    Math.sin(i * 0.32) * 31 + 221,
    0,
    0.56 + rand() * 0.39,
    e(0, 0, 31, 41, green) +
      rep(5, (j) => e(rand() * 41 - 20, rand() * 44 - 23, 4, 4, "#ffc040")),
  ),
);
save(
  "grove",
  rect(0, 0, 900, 340, "#5d3688") +
    e(466, 221, 163, 163, "#ffbd72") +
    e(466, 221, 146, 146, "#ffdd88") +
    path("M0 188Q121 180 211 108T412 136T643 130L871 191V340H0Z", "#965b9e") +
    path("M0 142Q132 140 245 209T548 180T900 178V340H0Z", "#eb8e83") +
    path("M0 160Q113 100 338 182T900 210V340H0Z", "#578462") +
    grove +
    path("M0 165Q127 204 300 259T900 170V340H0Z", "#93b557") +
    path(
      "M390 234Q270 246 280 300T137 340H242Q359 325 330 285T390 234",
      "#ffda80",
    ) +
    path("M0 190Q10 140 131 259T328 340H0Z", "#214634") +
    rep(4, (i) =>
      g(
        330 + i * 30,
        69 + Math.sin(i * 1.41) * 22,
        0,
        1,
        path("M0 0Q9 0 12 7Q17 0 25 0", "none", ink, 3),
      ),
    ) +
    path("M910 -33Q685 38 618 192M789 -9Q580 76 454 16", "none", ink, 16) +
    leaf(588, 46, 173, 1.7, green) +
    leaf(613, 40, 214, 1.4, teal) +
    leaf(659, 50, 133, 1.4) +
    leaf(628, 51, 228, 1.31, lime, green) +
    leaf(698, 87, 17, 2.6, teal) +
    leaf(779, 198, -25, 2.1, green) +
    leaf(619, 204, 211, 2.1, teal) +
    fruit(740, 154, 8, 1.7) +
    leaf(750, 57, 1, 1.82, green) +
    leaf(750, 57, 182, 1.25, lime, teal) +
    leaf(578, 217, 196, 1.8, green) +
    leaf(648, 211, 25, 2, green) +
    leaf(576, 205, 235, 1.6, lime, teal) +
    fruit(575, 286, 20, 2.1) +
    leaf(611, 179, 44, 1.5) +
    leaf(611, 179, 180, 1.41, teal) +
    slice(780, 327, -29, 2.32) +
    leaf(842, 249, -24, 2.1) +
    leaf(842, 249, 138, 1.75, green) +
    leaf(846, 255, 28, 1.9, teal) +
    star(280, 51, 0.91) +
    star(438, 104, 0.67) +
    star(248, 117, 0.5) +
    star(669, 224, 1.08) +
    star(683, 201, 0.4),
  900,
  340,
);
