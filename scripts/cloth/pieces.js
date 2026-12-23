// The pieces of the cloth which the site shows, each as a still and as a film. Every piece is the same silk under the same
// lamps (weave.js): only the place one looks at, how near, and how calm the wave is, change.
import { CUTS, LOOSE, SCENE, see } from './weave.js';

const closed = { ...LOOSE, edge: [[0, -3], [1, -3]], groups: [], clear: [] }; // no edge in the picture: every square in its place
/** where: [width / height, units across, right, up]; change: 'path in SCENE': value */
export const piece = ([aspect, across, x, y], change = {}, loose = {}) => {
  const S = structuredClone(SCENE);
  for (const [path, value] of Object.entries(change)) { const k = path.split('.'); let o = S; while (k.length > 1) o = o[k.shift()]; o[k[0]] = value; }
  return { S, cut: { aspect, camera: see(aspect, across, x, y), loose: { ...closed, ...loose } } };
};
const calm = { 'waves.0.amp': 3, 'waves.1.amp': 6 }, slow = { 'waves.0.amp': 4, 'waves.1.amp': 9 };
const curtain = { 'cloth.dir': -12, 'cloth.len': 13, 'waves.0.amp': 2.5, 'waves.0.dir': 24, 'waves.1.amp': 7.5, 'waves.1.dir': 6 }, across = { 'cloth.dir': -70, 'cloth.len': 11, 'waves.0.amp': 4, 'waves.1.amp': 8 };
const pleats = { 'cloth.dir': -24, 'cloth.len': 5.2, 'cloth.amp0': 30, 'cloth.amp1': 27, 'waves.0.amp': 3, 'waves.0.dir': 60, 'waves.1.amp': 6, 'waves.1.len': 15 };
const ending = { 'cloth.dir': -140, 'waves.0.amp': 4, 'waves.1.amp': 8 };
const meeting = { 'cloth.dir': 0, 'cloth.len': 15, 'cloth.phase': 3.1, 'cloth.phaseC': 0, 'cloth.phaseC2': 0.1, 'cloth.amp0': 38, 'cloth.amp1': 38, 'waves.0.amp': 2, 'waves.1.amp': 4.5, 'waves.1.dir': 0 };
const dunes = { 'cloth.dir': -90, 'cloth.len': 6.5, 'cloth.amp0': 17, 'cloth.amp1': 16, 'waves.0.amp': 3, 'waves.0.dir': 70, 'waves.1.amp': 6, 'waves.1.len': 13, 'waves.1.dir': 10 };
const fold = { ...calm, 'cloth.dir': -62, 'cloth.len': 14 };
const shelter = { ...calm, 'cloth.dir': -62, 'cloth.len': 9, 'cloth.amp0': 26, 'cloth.amp1': 24 }, quiet = { ...calm, 'cloth.dir': -100, 'cloth.len': 12, 'cloth.amp0': 26, 'cloth.amp1': 26 };
const coming = { scale: 13, whole: 0.7, fade: 1.1, spread: 0.3, rough: 1.1 };
const leaving = { 'waves.0.amp': 2.5, 'waves.1.amp': 5, 'lift.group': 1.35, 'lift.rise': 0.25, 'lift.stay': 0.55, 'lift.fall': 0.85 }, alone = { open: 14, curl: 6, spin: 46, shrink: 0 };
const silk = { 'cloth.dir': -58, 'cloth.len': 13, 'cloth.amp0': 28, 'cloth.amp1': 26 }, broad = { ...calm, 'cloth.dir': -150, 'cloth.len': 12, 'cloth.amp0': 26, 'cloth.amp1': 26 }, folds = { ...calm, 'cloth.dir': -10, 'cloth.len': 7, 'cloth.amp0': 20, 'cloth.amp1': 20 };
const near = (it, lens) => { it.cut.camera.lens = lens; return it; };
/** What the product window always covers is drawn soft: [left, below, right, above] in parts of the picture. Nobody sees it, and the rest gets the finer film. */
const under = (hide) => { const S = structuredClone(SCENE); S.hide = hide; return S; };

export const PIECES = {
  'home-wide': { S: under([0.43, 0.36, 0.94, 0.67]), cut: CUTS.wide },
  'home-middle': { S: structuredClone(SCENE), cut: CUTS.middle },
  'home-hand': { S: under([0.07, 0.08, 0.93, 0.5]), cut: CUTS.hand },
  // behind the promises: the shade of the cloth, with one golden ridge at its side
  'shade-wide': piece([1.6, 12.5, 15.5, -2.8], calm),
  'shade-hand': near(piece([1.28, 8.5, 0.5, -1.5], { ...calm, 'cloth.dir': -60, 'cloth.len': 12 }), 0.2),
  // the end of the home page: golden, whole, and the form stands on it
  'whole-wide': near(piece([3.6, 17, 1.5, -3], slow), 0.14),
  'whole-hand': near(piece([1.16, 8.5, 0, -2.6], slow), 0.14),
  // AI agents: row beside row, in folds like a curtain's
  'agents-wide': piece([3, 15, 4, 2.5], curtain),
  'agents-hand': piece([1.4, 8, 3, 2.5], curtain),
  // custom AI training: from loose to ordered
  'training-wide': piece([3, 15, 1.5, -0.8], slow, { ...coming, edge: [[-0.2, 1.35], [0.1, 0.95], [0.3, 0.55], [0.5, 0.05], [0.6, -0.25]] }),
  'training-hand': piece([1.4, 8.5, 0.5, -0.8], slow, { ...coming, edge: [[-0.2, 1.2], [0.1, 0.86], [0.4, 0.52], [0.8, 0.12], [1, -0.1]] }),
  // DataSquares: the same cloth across
  'datasquares-wide': piece([3, 15, -4, -11.5], across),
  'datasquares-hand': piece([1.4, 8, -1.5, -11.6], across),
  // the five jobs: papers in pleats, half light and half shade, an edge still open, two halves that meet, long waves
  'invoices-wide': piece([3, 15, 0, -2], pleats),
  'invoices-hand': piece([1.4, 8, 0.5, -2], pleats),
  'support-wide': piece([3, 8, 20, -6], calm),
  'support-hand': piece([1.4, 5, 20, -6], calm),
  'quotes-wide': piece([3, 15, 3, -1], ending, { ...coming, whole: 0.6, spread: 0.25, edge: [[0.3, -1.2], [0.55, -0.45], [0.72, 0.2], [0.85, 0.75], [1, 1.4]] }),
  'quotes-hand': piece([1.4, 8, 4, -1], ending, { ...coming, whole: 0.6, spread: 0.25, edge: [[0.1, -1.2], [0.4, -0.35], [0.62, 0.2], [0.85, 0.8], [1, 1.2]] }),
  'month-wide': piece([3, 14, 0, -1], meeting),
  'month-hand': piece([1.4, 9, 1, -1], meeting),
  'report-wide': piece([3, 17, 0, 2], dunes),
  'report-hand': piece([1.4, 9, 0, 1], dunes),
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
