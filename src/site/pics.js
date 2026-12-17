// One picture per project, made of rectangles on a grid. Kinds: 0 plain, 1 marked, 2 faint. mark: the one spot to look at. notes: [text lines, x, y, above the point]
const random = (s) => () => {
  s = (s * 16807) % 2147483647;
  return s / 2147483647;
};
export const WATTS = (() => {
  const r = random(20260526);
  return Array.from({ length: 96 }, (_, i) => {
    const v = 450 + 350 * Math.max(0, Math.cos(((i / 4 - 19) / 24) * 2 * Math.PI)) + (r() + r() - 1) * 120;
    return i > 56 && i < 60 ? 3500 : v;
  });
})();
const LIT = [
  '1000100111001111000111001111',
  '1100101000101000101000100110',
  '1010101000101000101000100110',
  '1001101111101111001111100110',
  '1000101000101010001000100110',
  '1000101000101001001000101111',
];
export const PIC = {
  ckd: {
    w: 86,
    h: 40,
    mark: [37, 37],
    draw: (put) =>
      [99, 73].forEach((good, k) => {
        for (let i = 0; i < 100; i++) put(k * 46 + (i % 10) * 4, Math.floor(i / 10) * 4, 3, 3, i < good ? 0 : 1);
      }),
    notes: [
      [['With the lab tests:', '99 of 100 right'], 0, -1.5, 1],
      [['Without them:', '73 of 100 right'], 46, -1.5, 1],
    ],
  },
  nura: {
    w: 86,
    h: 42,
    mark: [4, 4],
    draw: (put) => {
      for (let i = 0; i < 32; i++) {
        const a = (i % 8) * 11,
          b = Math.floor(i / 8) * 11;
        put(a + 3, b, 3, 9, 0);
        put(a, b + 3, 3, 3, 0);
        put(a + 6, b + 3, 3, 3, 0);
      }
    },
    notes: [[['32 phrases skip the AI and go straight to 911'], 0, -1.5, 1]],
  },
  jury: {
    w: 90,
    h: 57,
    mark: [0.5, 54.5],
    draw: (put) => {
      for (let i = 0; i < 510; i++) put((i % 30) * 3, Math.floor(i / 30) * 3, 2, 2, 0);
    },
    notes: [
      [['510 contracts it compares yours with'], 0, -1.5, 1],
      [['Yours'], 4, 53, 0],
    ],
  },
  leads: {
    w: 89,
    h: 42,
    mark: [1, 2],
    draw: (put) =>
      [35, 25, 20, 20].forEach((v, k) => {
        for (let i = 0; i < v; i++) put(k * 23 + (i % 5) * 4, 42 - (Math.floor(i / 5) + 1) * 6, 3, 5, 0);
      }),
    notes: [
      [['How each business earns its 100 points'], 0, -1.5, 1],
      [['Needs a', 'website'], 0, 43, 0],
      [['Can', 'pay'], 23, 43, 0],
      [['Easy to', 'reach'], 46, 43, 0],
      [['Could buy', 'more'], 69, 43, 0],
    ],
  },
  narai: {
    w: 112,
    h: 32,
    mark: [109, 29],
    draw: (put) => {
      for (let j = 0; j < 8; j++)
        for (let i = 0; i < 28; i++) put(i * 4, j * 4, 3, 3, j > 0 && j < 7 && LIT[j - 1][i] === '1' ? 0 : 2);
    },
    notes: [
      [['Every day you show up fills one square'], 0, -1.5, 1],
      [['Today'], 98, 33, 0],
    ],
  },
  bantay: {
    w: 96,
    h: 52,
    mark: [58, 0],
    draw: (put) =>
      WATTS.forEach((v, i) => {
        const t = Math.round((v / 3500) * 52);
        put(i, 52 - t, 1, t, v > 3000 ? 1 : 0);
      }),
    notes: [
      [['One simulated day,', 'a reading every 15 minutes'], 0, 32, 1],
      [['Third high reading:', 'the warning goes out'], 62, 0, 0],
    ],
  },
  rev: {
    w: 99,
    h: 51,
    mark: [98, 26],
    draw: (put) => {
      const r = random(77);
      for (let i = 0; i < 50; i++) {
        const hit = i === 49 ? 13 : Math.floor(r() * 26);
        for (let j = 0; j < 26; j++) put(i * 2, j * 2, 1, 1, j === hit ? 0 : 2);
      }
    },
    notes: [[['50 letters across, 26 tries each. One fits.', 'Positions made up, so nothing is spoiled.'], 0, -1.5, 1]],
  },
  trend: {
    w: 79,
    h: 39,
    mark: [45, 5],
    draw: (put) => {
      for (let i = 0; i < 200; i++) put((i % 20) * 4, Math.floor(i / 20) * 4, 3, 3, i < 31 ? 0 : 2);
    },
    notes: [
      [['200 teams, best first'], 0, -1.5, 1],
      [['We came 32nd'], 0, 40, 0],
    ],
  },
  ghost: {
    w: 89,
    h: 62,
    mark: [44, 30.5],
    draw: (put) => {
      for (let c = 0; c < 15; c++) {
        const a = (c % 5) * 19,
          b = Math.floor(c / 5) * 22;
        if (c === 7) {
          put(a, b, 13, 18, 0);
          continue;
        }
        put(a, b, 13, 1, 0);
        put(a, b + 17, 13, 1, 0);
        put(a, b + 1, 1, 16, 0);
        put(a + 12, b + 1, 1, 16, 0);
        for (let y = 1; y < 17; y++) for (let x = 1; x < 12; x++) if ((x + y) % 2) put(a + x, b + y, 1, 1, 2);
      }
    },
    notes: [[['15 cards: five roles, three of each'], 0, -1.5, 1]],
  },
};
// a new project works without a picture: a pattern made from its id, the same on both sides
export const pictureOf = (id) =>
  (PIC[id] ??= {
    w: 59,
    h: 35,
    mark: [29.5, 17.5],
    draw: (put) => {
      const r = random([...id].reduce((s, k) => (s * 31 + k.charCodeAt(0)) % 2147483646, 7) + 1);
      r();
      for (let y = 0; y < 9; y++)
        for (let x = 0; x < 8; x++) {
          const kind = x === 7 && y === 4 ? 1 : r() < 0.5 ? 0 : 2;
          for (const k of x === 7 ? [7] : [x, 14 - x]) put(k * 4, y * 4, 3, 3, kind);
        }
    },
    notes: [],
  });
console.assert(
  LIT.every((l) => l.length === 28),
  'every row of the habit grid is 28 days',
);
