// Draws the cloth beside the page, so that the page never waits for it, and measures its own pace.
import { weave, SCENE } from './weave.js';

const FPS = 30, LOOP = SCENE.loop;
let cloth, run = false, clock = 0, last = 0, from = 0, count = 0, slow = 0, level = 0, levels = [1.5];

const now = () => performance.timeOrigin + performance.now();
/** The moment of the loop: the page's clock, so that film and living cloth always show the same pose. */
const moment = () => ((((now() - clock) / 1000) % LOOP) + LOOP) % LOOP;

function tick(t) {
  if (!run) return;
  requestAnimationFrame(tick);
  if (t - last < 1000 / FPS - 3) return;
  last = t;
  cloth.frame(moment());
  count++;
  if (t - from < 1000) return;
  const pace = count * 1000 / (t - from);
  from = t; count = 0;
  // Behind for two seconds: draw a little less finely. Still behind at the coarsest: say so, and the film takes over.
  slow = pace < 25 ? slow + 1 : 0;
  if (slow >= 2 && level < levels.length - 1) { slow = 0; cloth.sharp = levels[++level]; }
  postMessage({ pace, sharp: cloth.sharp, behind: slow >= 3 });
}

onmessage = async ({ data: m }) => {
  if (m.canvas) {
    cloth = await weave(m.canvas, m.cut, { sharp: m.sharp, hole: m.hole });
    if (cloth.why) return postMessage({ no: cloth.why });
    levels = [m.sharp, 1.25, 1].filter((x, i) => !i || x < m.sharp);
    cloth.resize(m.w, m.h); cloth.frame(0);
    cloth.gl.canvas.addEventListener('webglcontextlost', () => { run = false; postMessage({ no: 'the graphics card was taken away' }); });
    postMessage({ ready: true });
  } else if (!cloth || cloth.why) return;
  else if (m.run) { clock = m.clock; if (!run) { run = true; slow = count = 0; from = last = performance.now(); requestAnimationFrame(tick); } }
  else if (m.rest) run = false;
  else if (m.w) { cloth.hole = m.hole; cloth.resize(m.w, m.h); if (!run) cloth.frame(moment()); }
};
