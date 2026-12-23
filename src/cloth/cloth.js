// The cloth moves. A still is there with the page; when the page has loaded, the film of the same moment comes up over it and
// runs in a loop without a seam. The film is made for the graphics chip, so that it stays smooth while the processor is busy.
// Out of sight, in a hidden tab and on Pause it rests. With motion switched off, on a data plan or on a very slow line, the
// still stays until somebody presses Play. The console says which of the two runs, and why.
const calm = matchMedia('(prefers-reduced-motion: reduce)'), saves = () => navigator.connection?.saveData === true || /2g/.test(navigator.connection?.effectiveType);
const wide = matchMedia('(min-width: 75rem)'), hand = matchMedia('(max-width: 47.99rem)');
const settled = new Promise((done) => (document.readyState === 'complete' ? done() : addEventListener('load', done, { once: true })));
const KINDS = { av1: 'video/webm; codecs="av01.0.12M.08"', h264: 'video/mp4; codecs="avc1.640033"' };
const SIZES = { hand: [780, 1626], middle: [1360, 1214], wide: [1920, 1334] }; // the largest film of each cut
const LOOP = 14; // seconds: every film is one loop of this length
const all = [];

/**
 * A film that starts again by itself stands still for a moment at the seam. So the page puts loop behind loop, while the
 * first one is still coming in, and for the player the film never ends. False when the browser can't: then it loops by itself.
 */
async function endless(film, src, type) {
  const Source = window.ManagedMediaSource ?? window.MediaSource;
  if (!Source?.isTypeSupported(type)) return false;
  const source = new Source(), url = URL.createObjectURL(source), opened = new Promise((done) => source.addEventListener('sourceopen', done, { once: true }));
  film.loop = false; film.src = url; await opened; URL.revokeObjectURL(url);
  const track = source.addSourceBuffer(type); source.duration = Infinity;
  const done = () => new Promise((ok, no) => { track.onupdateend = ok; track.onerror = no; });
  const add = (part) => { const ready = done(); track.appendBuffer(part); return ready; };
  const answer = await fetch(src); if (!answer.ok) throw new Error(answer.statusText);
  const parts = [], reader = answer.body.getReader();
  (async () => {
    for (let part = await reader.read(); !part.done; part = await reader.read()) { parts.push(part.value); await add(part.value); }
    const whole = await new Blob(parts).arrayBuffer(); let loops = 1, busy = false;
    const more = async () => {
      if (busy || film.currentTime < (loops - 0.7) * LOOP) return;
      busy = true; track.timestampOffset = loops++ * LOOP; await add(whole);
      if (film.currentTime > 6) { const ready = done(); track.remove(0, film.currentTime - 5); await ready; }
      busy = false;
    };
    film.addEventListener('timeupdate', more); more();
  })().catch((e) => film.dispatchEvent(new CustomEvent('gone', { detail: e.message })));
  return true;
}

let held = calm.matches || saves(); // one button holds every cloth of the page

// To set up one more film costs the graphics chip a moment, and a page that is being scrolled would halt for it. So a new film
// waits until the page has come to rest; its still is there meanwhile.
let scrolling = 0;
addEventListener('scroll', () => { clearTimeout(scrolling); scrolling = setTimeout(() => { scrolling = 0; for (const c of all) c.look(); }, 150); }, { passive: true });

class Cloth {
  constructor(box) {
    this.box = box; this.name = box.dataset.cloth; this.still = box.querySelector('img'); this.seen = false; this.failed = new Set();
    this.films = JSON.parse(box.dataset.film || '{}'); for (const cut in this.films) if (!Object.keys(this.films[cut]).length) delete this.films[cut];
    this.toggle = box.parentElement.querySelector('[data-hold]');
    if (!Object.keys(this.films).length) { this.say('still', 'there is no film of it'); return; }
    this.say('still', calm.matches ? 'motion is switched off' : saves() ? 'the visitor saves data' : 'the page is loading');
    this.toggle.hidden = false; this.toggle.addEventListener('click', () => hold(!held)); this.label();
    new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; this.look(); }, { rootMargin: '240px 0px' }).observe(box);
    for (const query of [wide, hand]) query.addEventListener('change', () => this.recut());
  }
  say(what, why) { this.box.dataset.shows = what; console.info(`Cloth "${this.name}": ${what}, because ${why}.`); }
  label() { if (this.toggle) { this.toggle.dataset.hold = held ? 'play' : 'pause'; this.toggle.setAttribute('aria-label', held ? 'Play the movement' : 'Pause the movement'); } }
  get kinds() { return Object.entries(this.films[this.cut]).filter(([kind]) => !this.failed.has(kind)); }
  get cut() { return hand.matches && this.films.hand ? 'hand' : wide.matches || !this.films.middle ? 'wide' : 'middle'; }

  look() {
    if (!this.seen || document.hidden || held) { this.film?.pause(); return; }
    if (this.film) this.play(); else if (!scrolling) this.begin();
  }
  async begin() {
    if (this.begun) return; this.begun = true;
    await settled; await this.still.decode().catch(() => {});
    const film = document.createElement('video');
    Object.assign(film, { muted: true, loop: true, playsInline: true, preload: 'auto', disableRemotePlayback: true }); film.setAttribute('aria-hidden', 'true'); film.tabIndex = -1;
    // if one kind of film can't be played here after all, the other one gets its turn
    film.addEventListener('error', () => {
      if (this.film !== film) return;
      this.drop(); this.failed.add(this.kind);
      if (this.kinds.length) this.look(); else { this.begun = true; this.say('still', 'the film could not be played'); }
    });
    // the first picture of the film is the still, so it may appear at once
    const shown = () => { film.classList.add('on'); this.say('film', `this machine plays ${this.kind} with the least work`); };
    film.requestVideoFrameCallback ? film.requestVideoFrameCallback(shown) : film.addEventListener('playing', shown, { once: true });
    const { kind, src } = await this.best(), alone = () => { if (this.film !== film) return; film.loop = true; film.src = src; this.look(); };
    this.kind = kind; this.made = this.cut; this.film = film; this.box.append(film);
    film.addEventListener('gone', alone, { once: true });
    if (!(await endless(film, src, KINDS[kind]).catch(() => false))) alone(); else this.look();
  }
  /** Some phones refuse to start a film by themselves, to save power: then the button offers it. */
  play() { this.film.play().catch((e) => { if (e.name === 'NotAllowedError') { this.say('still', 'the browser does not start films by itself'); hold(true); } }); }
  /** The film which this machine plays with the least work: on the graphics chip, not on the processor. */
  async best() {
    const [width, height] = SIZES[this.cut];
    const can = await Promise.all(this.kinds.map(async ([kind, src]) => {
      const i = await navigator.mediaCapabilities?.decodingInfo({ type: 'file', video: { contentType: KINDS[kind], width, height, bitrate: 2800000, framerate: 60 } }).catch(() => null);
      return { kind, src, ok: i ? i.supported : document.createElement('video').canPlayType(KINDS[kind]) !== '', easy: i?.powerEfficient };
    }));
    return can.find((c) => c.ok && c.easy) || can.filter((c) => c.ok).at(-1) || can.at(-1);
  }
  /** The window has got another cut of the picture: its film takes over. */
  recut() {
    if (this.film && this.made !== this.cut) { this.drop(); this.look(); }
  }
  drop() { const film = this.film; this.film = null; this.begun = false; film.remove(); film.removeAttribute('src'); film.load(); }
}
function hold(on) { held = on; for (const c of all) { c.label(); c.look(); } }
calm.addEventListener('change', () => hold(calm.matches));
document.addEventListener('visibilitychange', () => { for (const c of all) c.look(); });
for (const box of document.querySelectorAll('[data-cloth]')) all.push(new Cloth(box));

// The sections further down were left out of the first layout (styles/site.css). Now each gets its turn, when nothing else is to do.
settled.then(() => {
  const far = [...document.querySelectorAll('main > *')].filter((part) => getComputedStyle(part).contentVisibility === 'auto');
  const next = () => { const part = far.shift(); if (!part) return; part.style.contentVisibility = 'visible'; requestAnimationFrame(later); };
  const later = () => (window.requestIdleCallback ? requestIdleCallback(next, { timeout: 400 }) : setTimeout(next, 50)); later();
});
