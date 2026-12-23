// Which cloth one sees: the still while the page loads, then movement, always. The movement is drawn live where the graphics
// card keeps the pace, and is a film of the same loop everywhere else; both follow one clock, so that a change from one to
// the other shows the same pose. With motion switched off, or on a data plan, the still stays until somebody presses Play.
// The console says which of the three runs, and why.
const LOOP = 14; // seconds
const WAIT = 450; // how long the living cloth may take to get ready before the film starts without it
const calm = matchMedia('(prefers-reduced-motion: reduce)'), saves = () => navigator.connection?.saveData === true;
const wide = matchMedia('(min-width: 75rem)'), hand = matchMedia('(max-width: 47.99rem)');
const after = (ms) => new Promise((done) => setTimeout(done, ms));
const settled = new Promise((done) => (document.readyState === 'complete' ? done() : addEventListener('load', done, { once: true })));
const epoch = () => performance.timeOrigin + performance.now();
const all = [];
let held = calm.matches || saves(); // one button holds every cloth of the page

class Cloth {
  constructor(box) {
    this.box = box; this.name = box.dataset.cloth; this.only = box.dataset.only; this.still = box.querySelector('img');
    this.films = JSON.parse(box.dataset.film || '{}'); for (const cut in this.films) if (!Object.keys(this.films[cut]).length) delete this.films[cut]; this.cover = box.dataset.cover && document.querySelector(box.dataset.cover);
    this.seen = false; this.clock = 0; this.tries = 0;
    this.say('still', calm.matches ? 'motion is switched off' : saves() ? 'the visitor saves data' : 'the page is loading');
    this.toggle = box.parentElement.querySelector('[data-hold]');
    if (this.toggle) { this.toggle.hidden = false; this.toggle.addEventListener('click', () => hold(!held)); this.label(); }
    new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; this.look(); }, { rootMargin: this.only ? '240px 0px' : '80px 0px' }).observe(box);
    let wait; new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(() => this.resized(), 200); }).observe(box);
  }
  say(what, why) { this.shown = what; this.box.dataset.shows = what; console.info(`Cloth "${this.name}": ${what}, because ${why}.`); }
  label() { if (this.toggle) { this.toggle.dataset.hold = held ? 'play' : 'pause'; this.toggle.setAttribute('aria-label', held ? 'Play the movement' : 'Pause the movement'); } }
  get cut() { return hand.matches ? 'hand' : wide.matches || !this.films.middle ? 'wide' : 'middle'; }
  get moving() { return this.seen && !document.hidden && !held; }
  moment() { return (((epoch() - this.clock) / 1000) % LOOP + LOOP) % LOOP; }

  /** Runs or rests: out of sight, in a hidden tab and on pause nothing is drawn and nothing is played. */
  look() {
    if (this.moving && !this.begun) { this.begun = true; this.begin(); return; }
    if (!this.clock) return;
    if (this.moving) {
      if (this.stopped !== undefined) { this.clock = epoch() - this.stopped * 1000; this.stopped = undefined; }
      if (this.shown === 'live' || this.proving) this.worker?.postMessage({ run: 1, clock: this.clock });
      if (this.shown === 'film') this.film?.play().catch(() => {});
      if (this.owed) { this.owed = false; this.prove(); }
    } else if (this.stopped === undefined) {
      this.stopped = this.moment(); this.worker?.postMessage({ rest: 1 }); this.film?.pause();
    }
  }

  async begin() {
    await settled; await this.still.decode().catch(() => {});
    if (!this.films[this.cut]) return void console.info(`Cloth "${this.name}": there is no film of it, so the still stays.`);
    if (this.only) return this.roll('this piece is always a film');
    this.reel(); this.prepare(); // the film stands by
    await Promise.race([this.ready, after(WAIT)]);
    if (this.state !== 'ready') await this.roll(this.state === 'no' ? this.reason : 'the living cloth is not ready yet');
    else this.drop();
    if (await this.ready) this.prove();
  }

  // ---- the living cloth
  prepare() {
    this.state = 'preparing'; this.made = this.cut;
    this.ready = new Promise((done) => {
      const no = (why) => { this.state = 'no'; this.reason = why; this.quit(); done(false); if (this.shown === 'live') this.roll(why); else console.info(`Cloth "${this.name}": no living cloth here: ${why}.`); };
      if (!window.Worker || !HTMLCanvasElement.prototype.transferControlToOffscreen) return no('this browser cannot draw beside the page');
      const canvas = document.createElement('canvas'), m = this.measure(), dense = devicePixelRatio;
      canvas.setAttribute('aria-hidden', 'true'); this.canvas = canvas; this.box.append(canvas);
      this.worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
      this.worker.onerror = () => no('it could not start');
      this.worker.onmessage = ({ data }) => { if (data.no) no(data.no); else if (data.ready) { this.state = 'ready'; done(true); } else this.paced(data); };
      const off = canvas.transferControlToOffscreen();
      this.worker.postMessage({ canvas: off, cut: this.cut, sharp: dense >= 2 ? 1 : dense > 1.2 ? 1.25 : 1.5, ...m }, [off]);
    });
  }
  /** Shows the living cloth at once when nothing moves yet; under a running film it first proves its pace, unseen. */
  prove() {
    if (this.state !== 'ready') return;
    if (!this.moving) { this.owed = true; return; }
    this.paces = []; this.proving = true;
    if (!this.clock) this.clock = epoch();
    this.worker.postMessage({ run: 1, clock: this.clock });
    if (this.shown === 'still') this.live('it was ready in time');
  }
  paced({ pace, sharp, behind }) {
    this.box.dataset.pace = `${pace.toFixed(1)} at ${sharp}`;
    if (!this.moving) return;
    if (this.shown === 'live') { if (behind) { console.info(`Cloth "${this.name}": the living cloth fell behind, ${pace.toFixed(0)} pictures a second.`); this.roll('the living cloth fell behind'); } return; }
    if (!this.proving) return;
    this.paces.push(pace);
    if (this.paces.length < 3) return; // the first seconds don't count
    if (Math.min(...this.paces.slice(-2)) >= 26) this.live(`the graphics card keeps the pace, ${pace.toFixed(0)} pictures a second`);
    else if (this.paces.length > 7) this.rest(`the living cloth reaches only ${pace.toFixed(0)} pictures a second`);
  }
  async live(why) {
    if (this.shown === 'film' && this.film) { this.clock = epoch() - this.film.currentTime * 1000; this.worker.postMessage({ run: 1, clock: this.clock }); await after(150); }
    if (!this.canvas) return;
    this.proving = false; this.canvas.classList.add('on'); this.say('live', why);
    await after(700); if (this.shown === 'live') { this.film?.classList.remove('on'); this.film?.pause(); }
  }
  /** The film stays. The page may have been busy, so the living cloth gets two more chances, later. */
  rest(why) {
    this.proving = false; this.worker?.postMessage({ rest: 1 });
    if (++this.tries > 2) { this.quit(); console.info(`Cloth "${this.name}": the film stays, because ${why}.`); return; }
    console.info(`Cloth "${this.name}": the film goes on, because ${why}; the living cloth tries again in ${20 * this.tries} seconds.`);
    setTimeout(() => { if (this.shown === 'film') this.prove(); }, 20000 * this.tries);
  }
  quit() { this.worker?.terminate(); this.canvas?.remove(); this.worker = this.canvas = null; this.proving = false; }

  // ---- the film
  reel() {
    this.made = this.cut;
    return (this.coming ??= this.best().then((src) => {
      const film = document.createElement('video');
      Object.assign(film, { muted: true, loop: true, playsInline: true, preload: 'auto', disableRemotePlayback: true }); film.setAttribute('aria-hidden', 'true'); film.tabIndex = -1;
      film.src = src; return film;
    }));
  }
  drop() { const film = this.film, coming = this.coming; this.film = this.coming = null; film?.remove(); coming?.then((f) => { f.removeAttribute('src'); f.load(); }); }
  async roll(why) {
    if (!this.film) { this.film = await this.reel(); this.canvas ? this.canvas.before(this.film) : this.box.append(this.film); }
    const film = this.film, was = this.shown, picture = () => Promise.race([after(4000), new Promise((done) => (film.requestVideoFrameCallback ? film.requestVideoFrameCallback(() => done()) : film.addEventListener('timeupdate', done, { once: true })))]);
    // from the living cloth to the film: to the same moment of the loop
    if (this.clock) { if (!film.duration) await new Promise((done) => film.addEventListener('loadedmetadata', done, { once: true })); film.currentTime = (this.moment() + 0.1) % LOOP; }
    if (this.moving) await film.play().catch(() => {});
    await picture();
    this.clock = epoch() - film.currentTime * 1000; film.classList.add('on'); this.say('film', why);
    if (was === 'live') { await after(300); this.canvas?.classList.remove('on'); await after(600); if (this.worker) this.rest(why); }
    if (!this.moving) this.look();
  }
  /** The film which this machine plays with the least work: on the graphics chip, not on the processor. */
  async best() {
    const list = this.films[this.cut], kinds = { av1: 'video/webm; codecs="av01.0.08M.08"', vp9: 'video/webm; codecs="vp09.00.40.08"', h264: 'video/mp4; codecs="avc1.640028"' };
    const can = await Promise.all(Object.entries(list).map(async ([kind, src]) => {
      const i = await navigator.mediaCapabilities?.decodingInfo({ type: 'file', video: { contentType: kinds[kind], width: 1440, height: 1000, bitrate: 1400000, framerate: 30 } }).catch(() => null);
      return { kind, src, ok: i ? i.supported : document.createElement('video').canPlayType(kinds[kind]) !== '', easy: i?.powerEfficient };
    }));
    const it = can.find((c) => c.ok && c.easy) || can.filter((c) => c.ok).at(-1) || can.at(-1);
    this.box.dataset.reel = it.kind; return it.src;
  }

  // ---- its size, and what stands on it
  measure() {
    const b = this.box.getBoundingClientRect(), r = this.cover?.getBoundingClientRect(), dpr = Math.min(devicePixelRatio, hand.matches ? 2.5 : 2);
    return { w: Math.round(b.width * dpr), h: Math.round(b.height * dpr), hole: r ? [(r.left - b.left) / b.width, (r.top - b.top) / b.height, (r.right - b.left) / b.width, (r.bottom - b.top) / b.height] : null };
  }
  resized() {
    if (!this.begun || !this.made) return;
    if (this.made === this.cut) { this.worker?.postMessage(this.measure()); return; }
    // the window has got another cut of the picture: begin again with that one
    this.quit(); this.drop(); this.clock = 0; this.stopped = undefined; this.tries = 0; this.owed = false; this.begun = false;
    this.say('still', 'the window has another shape now'); this.look();
  }
}
function hold(on) { held = on; for (const c of all) { c.label(); c.look(); } }
calm.addEventListener('change', () => hold(calm.matches));
document.addEventListener('visibilitychange', () => { for (const c of all) c.look(); });
for (const box of document.querySelectorAll('[data-cloth]')) all.push(new Cloth(box));
