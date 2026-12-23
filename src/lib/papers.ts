/**
 * The first screen's picture: forty squares cut out of a company's papers, and the forty red squares of our mark
 * (eight by eight, 28 in the outer ring, 12 in the inner one). Everything here is worked out when the site is built;
 * the browser gets plain SVG and CSS.
 */

/** Which squares of the mark are red, row by row from the top. */
export const MARK = [
  '11111111',
  '10000001',
  '10111101',
  '10100101',
  '10100101',
  '10111101',
  '10000001',
  '11111111',
];

export const RED_SQUARES = MARK.flatMap((line, row) =>
  [...line].flatMap((cell, col) => (cell === '1' ? [{ row, col }] : [])),
);

const text = (x: number, y: number, size: number, words: string, more = '') =>
  `<text x="${x}" y="${y}" font-size="${size}"${more}>${words}</text>`;
const solid = (d: string) => `<path class="k" d="${d}"/>`;
const line = (d: string, width = 2, more = '') => `<path d="${d}"${width === 2 ? '' : ` stroke-width="${width}"`}${more}/>`;
const ring = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
const dot = (x: number, y: number, r: number) => `<circle class="k" cx="${x}" cy="${y}" r="${r}"/>`;
const ROUND = ' stroke-linecap="round" stroke-linejoin="round"';

/** A piece of twill, as a weaver draws it on squared paper. */
const twill = () => {
  let d = '';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y) % 4 < 2) d += `M${x * 7.5} ${y * 7.5}h6.5v6.5h-6.5z`;
  return solid(d);
};

/** A corner of a printed photograph: dots that grow. */
const halftone = () => {
  let dots = '';
  for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) {
    const r = 0.8 + 4.6 * Math.max(0, 1 - Math.hypot(x - 4.4, y - 1.6) / 5.2);
    dots += dot(5 + x * 10, 5 + y * 10, Math.round(r * 10) / 10);
  }
  return dots;
};

const bearing = () => {
  let balls = '';
  for (const a of [-52, -26, 0, 26, 52]) {
    const t = (a * Math.PI) / 180;
    balls += ring(Math.round((30 + 41 * Math.sin(t)) * 10) / 10, Math.round((66 - 41 * Math.cos(t)) * 10) / 10, 7.5);
  }
  return ring(30, 66, 52) + ring(30, 66, 30) + balls;
};

export interface Paper {
  art: string;
  /** Printed white on black. */
  dark?: true;
  /** So that another page can lay this one down again. */
  name?: string;
}

export const PAPERS: Paper[] = [
  { name: 'price', art: text(9, 51, 60, '₹', ' font-weight="500"') },
  { art: text(4, 34, 27, '8,450') + line('M0 45h60M0 50h60', 1.5) },
  { art: text(5, 30, 28, '40') + text(5, 51, 20, 'nos') },
  { art: solid('M0 0h3v42H0zM6 0h1.5v42H6zM10 0h5v42h-5zM18 0h2v42h-2zM23 0h4v42h-4zM30 0h1.5v42H30zM35 0h6v42h-6zM44 0h2v42h-2zM49 0h3v42h-3zM56 0h4v42h-4z') + text(3, 58, 16, '8 9014') },
  { art: line('M5 40c5-16 11-26 13-20s-7 23-3 21 9-17 12-15-4 13 0 12 6-11 9-10-2 9 2 8 8-9 17-15', 2.5, ROUND) + line('M0 50h60', 1) },
  { art: solid('M0 0h60v14H0z') + line('M0 37h60M23 14v46', 1.5) + text(4, 32, 17, '12') + text(28, 32, 17, '40.0') + text(4, 55, 17, '7') + text(28, 55, 17, '80.0') },
  { name: 'email', art: text(5, 27, 24, 'Re:') + text(19, 51, 24, 'Re:') },
  { art: ring(30, 30, 24) + ring(30, 30, 9) + dot(30, 13, 3) + dot(47, 30, 3) + dot(30, 47, 3) + dot(13, 30, 3) + line('M30 0v60M0 30h60', 1, ' stroke-dasharray="11 3 2 3"') },
  { art: ring(27, 35, 18) + ring(27, 35, 6) + line('M45 35V6M35.500 19V6M31 6h19') },
  { art: text(12, 34, 25, 'Ø 50', ' font-weight="500"') + line('M6 47h48M6 38v18M54 38v18', 1.5) + solid('M6 47l7-3.500v7zM54 47l-7-3.500v7z') },
  { art: line('M8 11h28', 5) + line('M8 24h52M8 33h52M8 42h52M8 51h30', 2.5) },
  { art: text(3, 37, 17.5, 'நன்றி') },
  { art: text(7, 36, 27, 'Eilt!') + line('M8 45c13-4 29 3 45-3', 2.5, ROUND) },
  { art: text(6, 25, 20, 'GST') + text(6, 50, 26, '18%'), dark: true },
  { art: line('M7 6h12v12H7zM7 24h12v12H7zM7 42h12v12H7z') + line('M10 11l4 4 9-12M10 29l4 4 9-12', 3) + line('M28 13h32M28 31h32M28 49h32', 2.5) },
  { name: 'figures', art: solid('M8 38h9v17H8zM21 29h9v26h-9zM34 33h9v22h-9zM47 14h9v41h-9z') + line('M3 56h57') },
  { art: line('M9 4v47h51') + line('M9 14c20 1 34 8 45 30', 3) + line('M9 48C24 43 38 26 56 10', 2, ' stroke-dasharray="4 3"') },
  { art: solid('M0 0h60v17H0z') + '<path class="w" d="M13 6h6v6h-6zM41 6h6v6h-6z"/>' + text(13, 52, 38, '14') },
  { name: 'phone', art: text(3, 38, 24, '0422') },
  { art: '<g transform="rotate(-14 30 30)">' + line('M-6 13h70v33H-6z', 3) + text(3, 39, 26, 'PAID') + '</g>' },
  { art: '<rect x="4" y="13" width="70" height="34" rx="4" stroke-width="2.500"/>' + text(10, 38, 24, 'TN 38') },
  { name: 'books', art: text(5, 29, 24, 'Total') + line('M0 41h60M0 47h60', 1.5) },
  { art: text(5, 40, 28, '−2%'), dark: true },
  { art: line('M18 20c0-10 24-12 24 2 0 10-12 10-12 20M30 51v1', 4, ROUND) },
  { art: line('M0 20h60M0 40h60M27 20v40', 1.5) + text(5, 15, 17, 'Sheet') + text(9, 36, 17, '7') + text(33, 36, 17, '12') + line('M0 58h60', 4) },
  { art: line('M13 11c-2 13-4 26-6 38M36 9C28 20 19 28 11 32c10 2 19 9 27 17M46 48v1', 3, ROUND) },
  { art: line('M0 18h60M0 42h60M13 0v60M53 0v60', 1) + line('M13 18h40v24H13z', 3.5) + solid('M49 38h8v8h-8z') + text(18, 36, 18, '=B4') },
  { art: text(6, 39, 32, 'cc:') },
  { art: '<path class="k" fill-rule="evenodd" d="M4 4h35v35H4zM9 9v25h25V9z"/>' + solid('M14 14h15v15H14zM44 4h5v10h-5zM54 9h6v5h-6zM44 24h10v5H44zM49 34h5v10h-5zM4 44h10v5H4zM19 49h5v11h-5zM29 44h10v5H29zM44 49h5v5h-5zM54 54h6v6h-6zM9 54h5v6H9zM34 54h5v6h-5z') },
  { art: text(5, 26, 21, 'Hall') + text(5, 53, 29, '2') },
  { art: line('M8 45a24 24 0 1 1 44 0', 2.5) + line('M30 36l11-17', 3, ROUND) + dot(30, 36, 4) + line('M9 33h5M30 11v5M46 33h5', 2) },
  { art: text(2, 37, 22, '±0.02', ' font-weight="500"') },
  { art: text(-9, 25, 20, 'same price') + text(-22, 47, 20, 'as last time') },
  { art: line('M20 17c-15 4-13 31 0 27s10-29 0-27M36 14c-1 10-2 20-2 30M52 14c-6 8-11 12-17 15 8 3 12 9 17 15', 3, ROUND) },
  { art: line('M0 7l30 27L60 7M0 60l23-32M60 60L37 28') },
  { art: text(9, 51, 60, '€', ' font-weight="500"'), dark: true },
  { art: line('M-4 20C14 18 20 31 34 31s18-15 30-13', 6) + line('M29 64c1-13 5-20 5-33S26 8 30-4M0 46l30-6M47 64l8-42') + solid('M29 26h10v10H29z') },
  { art: bearing() },
  { art: twill() },
  { art: halftone() },
];

/** One of the forty by its name. */
export const paper = (name: string) => PAPERS.find((p) => p.name === name)!;

export interface Place {
  /** Position in the picture: 0..1 across the part left of the mark, and in squares from the top. */
  x: number;
  y: number;
  turn: number;
  /** The same for a narrow screen, in squares from the left and from the top. */
  nx: number;
  ny: number;
  nturn: number;
  /** The square of the mark its red square goes to. */
  row: number;
  col: number;
  /** Seconds before it starts. */
  wait: number;
}

/** The same "random" numbers in every build. */
const numbers = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const round = (n: number, by = 1000) => Math.round(n * by) / by;

interface Spot { x: number; y: number; turn: number }

/** Push papers that lie too much on each other apart, inside the given frame. */
const spread = (spots: Spot[], gap: number, frame: (s: Spot) => boolean, inside: (s: Spot) => void) => {
  for (let pass = 0; pass < 220; pass++) {
    for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) {
      const a = spots[i], b = spots[j];
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01;
      if (d < gap) {
        const push = ((gap - d) / d) * 0.25;
        a.x -= dx * push; a.y -= dy * push; b.x += dx * push; b.y += dy * push;
      }
    }
    for (const s of spots) if (!frame(s)) inside(s);
  }
};

const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

/** Wide screen: loose at the left edge, calmer and straighter towards the mark. In squares, 21 wide and 10 high. */
const WIDE = 21.4;
const wide = (): Spot[] => {
  const next = numbers(20210120);
  const spots: Spot[] = [];
  for (let i = 0; i < PAPERS.length; i++) {
    const col = i % 10, row = Math.floor(i / 10);
    const loose = 1 - col / 11;
    spots.push({
      x: (col + 0.5) * (WIDE / 10) + (next() - 0.5) * 2.6 * loose - 0.9,
      y: (row + 0.5) * 2.05 - 0.3 + (next() - 0.5) * 2.4 * loose,
      turn: (next() - 0.5) * 46 * loose ** 1.4,
    });
  }
  spread(spots, 1.86, (s) => s.y >= 0.1 && s.y <= 7.05 && s.x >= -1 && s.x <= WIDE - 1.5, (s) => {
    s.y = clamp(s.y, 0.1, 7.05);
    s.x = clamp(s.x, -1, WIDE - 1.5);
  });
  return spots;
};

/** Narrow screen: 19.5 squares wide, 14 high; the mark stands at the bottom right, eight by eight, one square in. */
const narrow = (): Spot[] => {
  const next = numbers(641035);
  const spots: Spot[] = [];
  const free = (s: Spot) => s.x < 8.4 || s.y < 3.2;
  while (spots.length < PAPERS.length) {
    const s = { x: next() * 19.6 - 0.8, y: next() * 12.4 - 0.2, turn: (next() - 0.5) * 40 };
    if (free(s)) spots.push(s);
  }
  spread(spots, 1.95, (s) => free(s) && s.x >= -0.8 && s.x <= 18.4 && s.y >= -0.3 && s.y <= 12, (s) => {
    s.x = clamp(s.x, -0.8, 18.4);
    s.y = clamp(s.y, -0.3, 12);
    if (!free(s)) { if (s.x - 8.4 < s.y - 3.2) s.x = 8.3; else s.y = 3.1; }
  });
  return spots;
};

export const PLACES: Place[] = (() => {
  const next = numbers(7);
  const w = wide(), n = narrow();
  // Papers that lie higher go to higher rows, those further left to squares further left: no flight crosses another.
  const order = w.map((s, i) => ({ s, i })).sort((a, b) => a.s.y - b.s.y);
  const places: Place[] = [];
  let at = 0;
  for (let row = 0; row < 8; row++) {
    const cells = RED_SQUARES.filter((c) => c.row === row);
    const group = order.slice(at, at + cells.length).sort((a, b) => a.s.x - b.s.x);
    at += cells.length;
    group.forEach(({ s, i }, k) => {
      places[i] = {
        x: round(s.x / WIDE), y: round(s.y, 100), turn: round(s.turn, 10),
        nx: round(n[i].x, 100), ny: round(n[i].y, 100), nturn: round(n[i].turn, 10),
        row, col: cells[k].col,
        // Laid row by row from the bottom, as cloth grows on a loom.
        wait: round(0.15 + (7 - row) * 0.065 + next() * 0.09, 100),
      };
    });
  }
  return places;
})();
