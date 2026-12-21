// Lumia 625, study 07. The grid is stationary behind a rising black mask.
// Back exposes the grid from the top as the whole viewer drops away.
const zero = { 0: 0, 1: 0 };
const clear = { 0: 350, 1: 350 };
export const enter = {
  duration: 460,
  mask: { 0: 350, 33: 100, 67: 60, 100: 27, 133: 0 },
  photo: { 216: 0, 233: 1 },
  drop: { 233: 4, 267: 2, 333: 0 },
  gridBar: { 0: 0, 17: 13, 33: 22, 67: 31 },
  photoBar: { 67: 31, 100: 22, 133: 15, 200: 0 },
  actions: { 267: 31, 300: 18, 333: 9, 367: 1, 400: -2, 460: 0 },
};
export const exit = {
  duration: 560,
  mask: clear,
  photo: { 350: 1, 367: 0 },
  drop: {
    134: 0,
    167: 2,
    200: 5,
    234: 18,
    267: 26,
    300: 76,
    334: 108,
    367: 138,
  },
  gridBar: { 317: 31, 367: 0 },
  photoBar: { 0: 0, 17: 17, 34: 29, 67: 31 },
  actions: zero,
};
