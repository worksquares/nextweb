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
const dunes = { 'cloth.dir': -90, 'cloth.len': 6.5, 'cloth.amp0': 28, 'cloth.amp1': 26, 'waves.0.amp': 3, 'waves.0.dir': 70, 'waves.1.amp': 7, 'waves.1.len': 13, 'waves.1.dir': 10 };
const thread = { ...calm, 'cloth.dir': -66, 'cloth.len': 10 }, lines = { ...calm, 'cloth.dir': -42 }, valley = { ...calm, 'cloth.dir': -62, 'cloth.len': 9 };
const coming = { scale: 13, whole: 0.7, fade: 1.1, spread: 0.3, rough: 1.1 };
const leaving = { 'waves.0.amp': 2.5, 'waves.1.amp': 5, 'lift.group': 1.35, 'lift.rise': 0.25, 'lift.stay': 0.55, 'lift.fall': 0.85 }, alone = { open: 14, curl: 6, spin: 46, shrink: 0 };
const near = (it, lens) => { it.cut.camera.lens = lens; return it; };
/** What the product window always covers is drawn soft: [left, below, right, above] in parts of the picture. Nobody sees it, and the rest gets the finer film. */
const under = (hide) => { const S = structuredClone(SCENE); S.hide = hide; return S; };

export const PIECES = {
  'home-wide': { S: under([0.43, 0.36, 0.94, 0.67]), cut: CUTS.wide },
  'home-middle': { S: structuredClone(SCENE), cut: CUTS.middle },
  'home-hand': { S: under([0.07, 0.08, 0.93, 0.5]), cut: CUTS.hand },
  // behind the promises: the shade of the cloth, with one golden ridge at its side
  'shade-wide': piece([1.6, 12.5, 15.5, -2.8], calm),
  'shade-hand': piece([1, 7.5, 16, -4.2], calm),
  // the end of the home page: near, golden, whole
  'whole-wide': piece([3.2, 12.5, 0.8, -4.4], slow),
  'whole-hand': piece([1.6, 7, 0.5, -3.6], slow),
  // AI agents: row beside row, in folds like a curtain's
  'agents-wide': piece([3, 15, 4, 2.5], curtain),
  'agents-hand': piece([1.4, 8, 3, 2.5], curtain),
  // custom AI training: from loose to ordered
  'training-wide': piece([3, 16, -3, 1.5], slow, { ...coming, edge: [[-0.2, 1.35], [0.1, 0.95], [0.3, 0.55], [0.5, 0.05], [0.6, -0.25]], groups: [[0.12, 0.6, 1.2, 1.1], [0.3, 0.3, 3.6, 1], [0.05, 0.85, 6.2, 1.1], [0.4, 0.1, 8.4, 1], [0.2, 0.5, 11, 1]] }),
  'training-hand': piece([1.4, 9, -5, -0.5], slow, { ...coming, edge: [[-0.2, 1.2], [0.1, 0.86], [0.4, 0.52], [0.8, 0.12], [1, -0.1]], groups: [[0.2, 0.6, 1.2, 0.9], [0.5, 0.3, 5, 0.9], [0.1, 0.8, 9, 0.9]] }),
  // DataSquares: the same cloth across, mostly in the shade
  'datasquares-wide': piece([3, 15, -4, -9.6], across),
  'datasquares-hand': piece([1.4, 8, -1, -10], across),
  // the five jobs: papers in pleats, half light and half shade, an edge still open, two halves that meet, long waves
  'invoices-wide': piece([3, 15, 0, -2], pleats),
  'invoices-hand': piece([1.4, 8, 0.5, -2], pleats),
  'support-wide': piece([3, 8, 17.5, -4.6], calm),
  'support-hand': piece([1.4, 5, 17, -4.6], calm),
  'quotes-wide': piece([3, 15, 3, -1], ending, { ...coming, whole: 0.6, spread: 0.25, edge: [[0.3, -1.2], [0.55, -0.45], [0.72, 0.2], [0.85, 0.75], [1, 1.4]] }),
  'quotes-hand': piece([1.4, 8, 4, -1], ending, { ...coming, whole: 0.6, spread: 0.25, edge: [[0.1, -1.2], [0.4, -0.35], [0.62, 0.2], [0.85, 0.8], [1, 1.2]] }),
  'month-wide': piece([3, 14, 0, -1], meeting),
  'month-hand': piece([1.4, 9, 1, -1], meeting),
  'report-wide': piece([3, 17, 0, 2], dunes),
  'report-hand': piece([1.4, 9, 0, 1], dunes),
  // the company: so near that one sees the threads
  'company-wide': near(piece([3, 3.6, -1.5, -3.4], { 'waves.0.amp': 2.5, 'waves.1.amp': 6 }), 0.16),
  'company-hand': near(piece([1.4, 2.5, -1.7, -3.4], { 'waves.0.amp': 2.5, 'waves.1.amp': 6 }), 0.16),
  // contact: one square leaves its place in the whole cloth, and finds it again
  'contact-wide': near(piece([3, 6, -2.5, -3.1], leaving, { ...alone, lone: [0.64, 0.68, 13], wind: [0.06, 0.2, -0.12], part: 0.1 }), 0.18),
  'contact-hand': near(piece([1.4, 4.2, -2.9, -3], leaving, { ...alone, lone: [0.6, 0.64, 13], wind: [0.05, 0.3, -0.18], part: 0.14 }), 0.18),
  // how we work: one golden fold from the left to the right
  'how-wide': piece([3, 14, 0.5, -1.5], thread),
  'how-hand': piece([1.4, 7.5, 1, -1.2], thread),
  // documents: row under row, like the lines of a page
  'documents-wide': piece([3, 7, 0.8, 0.4], lines),
  'documents-hand': piece([1.4, 4.2, -0.6, 1], lines),
  // language: the same row begins in gold and goes on in petrol, as a sentence does in two languages
  'language-wide': near(piece([3, 9, 3.4, -5.5], calm), 0.14),
  'language-hand': near(piece([1.4, 5, 3.6, -5.5], calm), 0.14),
  // in-house: a sheltered place between two ridges
  'inhouse-wide': piece([3, 13, 3, 2], valley),
  'inhouse-hand': piece([1.4, 9, 2.4, 2], valley),
  // your data: quiet, in the shade
  'data-wide': piece([3, 14, 16.5, -5], calm),
  'data-hand': piece([1.4, 8, 17, -5], calm),
  // a page that isn't there: one square is missing
  'gap-wide': near(piece([3, 4.6, -2.7, -3.1], leaving, { ...alone, lone: [0.62, 0.42, 13], wind: [0.4, 6, -3], part: 0.1 }), 0.18),
  'gap-hand': near(piece([1.4, 3, -2.9, -3], leaving, { ...alone, lone: [0.6, 0.42, 13], wind: [0.4, 6, -3], part: 0.1 }), 0.18),
};
