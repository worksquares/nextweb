// The pieces of the cloth which the site shows as pictures and films only. The one on the home page's first screen is drawn
// live as well and lies in src/cloth/weave.js. Every piece is the same silk under the same lamps: only the place one looks
// at, how near, and how calm the wave is, change. draw.mjs makes the files from this list.
import { CUTS, LOOSE, SCENE, see } from '../../src/cloth/weave.js';

const closed = { ...LOOSE, edge: [[0, -3], [1, -3]], groups: [], clear: [] }; // no edge in the picture: every square in its place
/** where: [width / height, units across, right, up]; change: 'path in SCENE': value */
const piece = ([aspect, across, x, y], change = {}, loose = {}) => {
  const S = structuredClone(SCENE); S.grade.grain = 0;
  for (const [path, value] of Object.entries(change)) { const k = path.split('.'); let o = S; while (k.length > 1) o = o[k.shift()]; o[k[0]] = value; }
  return { S, cut: { aspect, camera: see(aspect, across, x, y), loose: { ...closed, ...loose } } };
};
const calm = { 'waves.0.amp': 3, 'waves.1.amp': 6 }, slow = { 'waves.0.amp': 4, 'waves.1.amp': 9 };
const curtain = { 'cloth.dir': -12, 'cloth.len': 13, 'waves.0.amp': 4, 'waves.1.amp': 8, 'waves.1.dir': 4 }, across = { 'cloth.dir': -70, 'cloth.len': 11, 'waves.0.amp': 4, 'waves.1.amp': 8 };
const fold = { ...calm, 'cloth.dir': -62, 'cloth.len': 14 };
const shelter = { ...calm, 'cloth.dir': -62, 'cloth.len': 9, 'cloth.amp0': 26, 'cloth.amp1': 24 }, quiet = { ...calm, 'cloth.dir': -100, 'cloth.len': 12, 'cloth.amp0': 26, 'cloth.amp1': 26 };
const coming = { scale: 13, whole: 0.7, fade: 1.1, spread: 0.3, rough: 1.1 };
const leaving = { 'waves.0.amp': 2.5, 'waves.1.amp': 5, 'lift.group': 1.35, 'lift.rise': 0.25, 'lift.stay': 0.55, 'lift.fall': 0.85 }, alone = { open: 14, curl: 6, spin: 46, shrink: 0 };
const silk = { 'cloth.dir': -58, 'cloth.len': 13, 'cloth.amp0': 28, 'cloth.amp1': 26 }, broad = { ...calm, 'cloth.dir': -150, 'cloth.len': 12, 'cloth.amp0': 26, 'cloth.amp1': 26 }, folds = { ...calm, 'cloth.dir': -10, 'cloth.len': 7, 'cloth.amp0': 20, 'cloth.amp1': 20 };
const near = (it, lens) => { it.cut.camera.lens = lens; return it; };
const still = structuredClone(SCENE); still.grade.grain = 0;

export const PIECES = {
  'home-wide': { S: still, cut: CUTS.wide },
  'home-middle': { S: still, cut: CUTS.middle },
  'home-hand': { S: still, cut: CUTS.hand },
  // behind the promises: the shade of the cloth, with one golden ridge at its side
  'shade-wide': piece([1.6, 12.5, 15.5, -2.8], calm),
  'shade-hand': piece([1, 7.5, 16, -4.2], calm),
  // the end of the home page: near, golden, whole
  'whole-wide': piece([3.2, 12.5, -1.2, -3.6], slow),
  'whole-hand': piece([1.6, 7, 0.5, -3.6], slow),
  // AI agents: row beside row, in folds like a curtain's
  'agents-wide': piece([3, 15, 4, 2.5], curtain),
  'agents-hand': piece([1.4, 8, 3, 2.5], curtain),
  // custom AI training: from loose to ordered
  'training-wide': piece([3, 16, -3, 1.5], slow, { ...coming, edge: [[-0.2, 1.35], [0.1, 0.95], [0.3, 0.55], [0.5, 0.05], [0.6, -0.25]], groups: [[0.12, 0.6, 1.2, 1.1], [0.3, 0.3, 3.6, 1], [0.05, 0.85, 6.2, 1.1], [0.4, 0.1, 8.4, 1], [0.2, 0.5, 11, 1]] }),
  'training-hand': piece([1.4, 9, -5, -0.5], slow, { ...coming, edge: [[-0.2, 1.2], [0.1, 0.86], [0.4, 0.52], [0.8, 0.12], [1, -0.1]], groups: [[0.2, 0.6, 1.2, 0.9], [0.5, 0.3, 5, 0.9], [0.1, 0.8, 9, 0.9]] }),
  // DataSquares: the same cloth across, mostly in the shade
  'datasquares-wide': piece([3, 15, -4, -8], across),
  'datasquares-hand': piece([1.4, 8, -1, -8.5], across),
  // the company: one broad fold that comes from the other side
  'company-wide': near(piece([3, 13, 1, -1], broad), 0.28),
  'company-hand': near(piece([1.4, 7.5, 1, -1], broad), 0.28),
  // contact: the whole silk, and one square which leaves its place and finds it again
  'contact-wide': near(piece([3, 12, 2, -1], { ...leaving, ...silk }, { ...alone, lone: [0.6, 0.55, 13], wind: [0.1, 0.5, -0.3], part: 0.3 }), 0.26),
  'contact-hand': near(piece([1.4, 7, 2, -1.2], { ...leaving, ...silk }, { ...alone, lone: [0.62, 0.5, 13], wind: [0.1, 0.5, -0.3], part: 0.3 }), 0.26),
  // how we work: one golden fold from the left to the right
  'how-wide': piece([3, 14, 0, -1.6], fold),
  'how-hand': piece([1.4, 8, 0.5, -1.4], fold),
  // documents: row under row, like the lines of a page
  'documents-wide': near(piece([3, 13, -3, -2.4], calm), 0.28),
  'documents-hand': near(piece([1.4, 7, -3.2, -2.4], calm), 0.28),
  // language: soft folds side by side, no two alike
  'language-wide': near(piece([3, 13, 2, 1], folds), 0.28),
  'language-hand': near(piece([1.4, 7.5, 1, 1], folds), 0.28),
  // in-house: a sheltered place between golden ridges
  'inhouse-wide': piece([3, 16, 0, -0.6], shelter),
  'inhouse-hand': piece([1.4, 10, 1, 0], shelter),
  // your data: one long quiet fold
  'data-wide': piece([3, 14, 0, -1.5], quiet),
  'data-hand': piece([1.4, 8, 0, -1.5], quiet),
  // a page that isn't there: one square is missing. A still, it has no film
  'gap-wide': near(piece([3, 2, -2.7, -3.1], leaving, { ...alone, lone: [0.62, 0.42, 13], wind: [0.4, 6, -3], part: 0.1 }), 0.1),
  'gap-hand': near(piece([1.4, 1.3, -2.8, -3.1], leaving, { ...alone, lone: [0.6, 0.42, 13], wind: [0.4, 6, -3], part: 0.1 }), 0.1),
};
