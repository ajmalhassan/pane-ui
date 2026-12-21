// Time in milliseconds from the start of each native run. Distances are
// measured on a 210-wide reference viewport. See motion studies 05 and 06.
// Integer time keys enumerate in ascending order, including on Hermes.

const stationary = { 0: 0, 100: 0 };
const full = { 0: 1, 100: 1 };

const page = {
  duration: 630,
  list: { 0: 1, 17: 0.44, 51: 0.18, 117: 0.04, 150: 0 },
  preview: { 0: 1, 14: 0 },
  label: { 0: 1, 84: 1, 110: 0 },
  labelX: { 51: 0, 84: -5, 114: -9 },
  labelY: { 0: 0, 51: 3, 84: 43, 114: 112 },
  scaleX: { 51: 1, 84: 1.29, 114: 1.4 },
  scaleY: { 51: 1, 84: 0.85, 114: 0.55 },
  listBar: { 0: 0, 17: 16, 51: 26, 84: 32 },
  listActions: stationary,
  body: { 290: 0, 302: 1 },
  bodyY: { 317: -1, 384: 0 },
  bodyScale: { 284: 0.82, 317: 0.9, 351: 0.98, 384: 1 },
  title: { 371: 0, 398: 1 },
  titleX: stationary,
  titleY: { 368: -23, 401: -15, 435: -13, 468: -7, 501: -4, 551: -1.5, 617: 0 },
  detailBar: { 254: 32, 284: 16, 317: 9, 351: 3, 384: 0 },
  detailActions: {
    317: 30,
    351: 14,
    384: 9,
    417: -2,
    451: -4,
    517: -3,
    617: 0,
  },
};

// Panorama labels travel across the viewport. The destination rises at
// full size. Keep the same slots and settling behavior as a regular page.
const panorama = {
  ...page,
  list: { 0: 1, 17: 0.52, 57: 0.4, 97: 0 },
  label: { 0: 1, 57: 1, 97: 0.46, 148: 0 },
  labelX: { 0: 0, 17: 2, 57: 2, 97: 78, 148: 182 },
  labelY: { 0: 0, 17: 6, 57: 6, 97: 43, 148: 95 },
  scaleX: full,
  scaleY: full,
  listBar: { 0: 0, 57: 0, 97: 32 },
  body: { 264: 0, 297: 1 },
  bodyY: { 264: 90, 297: 54, 377: 9, 457: 2, 497: 0 },
  bodyScale: full,
  title: { 337: 0, 373: 1 },
  titleX: { 377: 9, 457: 0 },
  titleY: { 337: -26, 377: -10, 457: 0 },
  detailBar: { 328: 32, 377: 2, 457: 0 },
  detailActions: { 347: 32, 377: 15, 457: -4, 517: -3, 617: 0 },
};

const reveal = { 234: 0, 251: 0.16, 284: 0.5, 317: 0.87, 374: 1 };
const drop = {
  0: 0,
  17: 2,
  51: 3,
  84: 9,
  117: 13,
  150: 39,
  184: 55,
  217: 78,
  251: 108,
};
const fade = { 189: 1, 217: 0.6, 241: 0 };
// A single return rule. The panorama reference cuts to its restored
// list, so the missing in-between frames use the continuous page study.
const back = {
  duration: 690,
  list: reveal,
  preview: reveal,
  label: { 240: 0, 254: 0.46, 284: 1 },
  labelX: { 254: -3, 334: -3, 384: 0 },
  labelY: { 249: -14, 284: -8, 317: -4, 384: 0 },
  scaleX: { 249: 1.04, 317: 1 },
  scaleY: { 249: 0, 284: 0.66, 317: 1 },
  listBar: { 284: 32, 317: 9, 351: 5, 384: 0 },
  listActions: { 351: 30, 384: 10, 417: 4, 451: -4, 484: -5, 584: -3, 684: 0 },
  body: fade,
  bodyY: drop,
  bodyScale: full,
  title: fade,
  titleX: stationary,
  titleY: drop,
  detailBar: { 0: 0, 17: 23, 51: 32 },
  detailActions: stationary,
};

export const listDetailTracks = { page, panorama, back };
