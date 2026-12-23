// Keeps every enquiry before anything else happens to it, and sends it until it has arrived.
//
// Three files in one folder, each with one JSON object a line:
//   enquiries.jsonl  every enquiry, written and flushed to the disk before the visitor gets an answer
//   sent.jsonl       the numbers of those the mail server has taken
//   robots.jsonl     what came with the hidden field filled in; nobody is mailed about it, but it can be looked up
//
// What stands in the first file and not in the second is still to be sent: after a mail server that was away, a
// restart or a crash the service reads both and goes on. An email can therefore arrive twice (the mail server took it
// and the service died before it could write that down), and it can never be missing.
import { mkdir, open, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';

const ROBOTS_FILE_LIMIT = 5 * 1024 * 1024;
/** Nothing answers there, or it doesn't let us in: the next email would fail in the same way. */
const NO_WAY_IN = new Set(['ECONNECTION', 'ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'ENOTFOUND', 'EDNS', 'EAI_AGAIN', 'EHOSTUNREACH', 'ENETUNREACH', 'ESOCKET', 'ETLS', 'EAUTH', 'ENOAUTH', 'EPROTOCOL']);

export class Enquiries {
  #dir;
  #send;
  #log;
  #firstWait;
  #longestWait;
  #wait;
  #timer = null;
  #running = null;
  #again = false;
  #stopped = false;
  #writing = Promise.resolve();
  /** Files whose last line may be cut off, because writing it failed. */
  #cut = new Set();
  /** Kept and not yet sent, oldest first. */
  #open = new Map();

  /**
   * @param {{ dir: string, send: null | ((enquiry: object) => Promise<void>), log?: (line: string) => void, firstWait?: number, longestWait?: number }} options
   *   send is null while there are no mail settings: enquiries are kept, and go out once there are some.
   */
  constructor({ dir, send, log = console.log, firstWait = 60_000, longestWait = 60 * 60_000 }) {
    this.#dir = dir;
    this.#send = send;
    this.#log = log;
    this.#firstWait = firstWait;
    this.#longestWait = longestWait;
    this.#wait = firstWait;
  }

  get waiting() { return this.#open.size; }

  get sends() { return this.#send !== null; }

  /** Reads what is there from before and starts to send what is still open. */
  async start() {
    await mkdir(this.#dir, { recursive: true });
    const sent = new Set((await this.#read('sent.jsonl')).map((line) => line.id));
    for (const enquiry of await this.#read('enquiries.jsonl')) if (!sent.has(enquiry.id)) this.#open.set(enquiry.id, enquiry);
    if (this.waiting) this.#log(`${this.waiting} kept from before and not yet sent`);
    if (!this.sends) this.#log('no mail settings: enquiries are kept and wait');
    this.#sendOpen();
  }

  /** Resolves with the enquiry's number once it is safe on the disk. The email follows by itself. */
  async keep(fields) {
    const enquiry = { id: randomUUID(), at: new Date().toISOString(), ...fields };
    await this.#append('enquiries.jsonl', enquiry);
    this.#open.set(enquiry.id, enquiry);
    this.#log(`enquiry ${enquiry.id} kept`);
    this.#wait = this.#firstWait;
    this.#sendOpen();
    return enquiry.id;
  }

  /** For the day the disk refuses to write: straight to the mail server, or an error. */
  async sendUnkept(fields) {
    if (!this.sends) throw new Error('no mail settings');
    const enquiry = { id: randomUUID(), at: new Date().toISOString(), ...fields };
    await this.#send(enquiry);
    this.#log(`enquiry ${enquiry.id} sent without being kept`);
    return enquiry.id;
  }

  async keepRobot(fields) {
    const size = await stat(join(this.#dir, 'robots.jsonl')).then((s) => s.size, () => 0);
    if (size < ROBOTS_FILE_LIMIT) await this.#append('robots.jsonl', { at: new Date().toISOString(), ...fields });
  }

  /** Lets the email on its way finish and starts no other. */
  async stop() {
    this.#stopped = true;
    clearTimeout(this.#timer);
    await this.#running;
    await this.#writing;
  }

  #sendOpen() {
    if (!this.sends || this.#stopped || !this.waiting) return;
    if (this.#running) { this.#again = true; return; }
    clearTimeout(this.#timer);
    this.#running = this.#round().finally(() => {
      this.#running = null;
      if (this.#stopped || !this.waiting) return;
      if (this.#again) { this.#again = false; this.#sendOpen(); return; }
      this.#log(`${this.waiting} not yet sent, next try in ${Math.round(this.#wait / 1000)} s`);
      this.#timer = setTimeout(() => this.#sendOpen(), this.#wait);
      this.#timer.unref?.();
      this.#wait = Math.min(this.#wait * 2, this.#longestWait);
    });
  }

  async #round() {
    for (const [id, enquiry] of [...this.#open]) {
      if (this.#stopped) return;
      try {
        await this.#send(enquiry);
      } catch (error) {
        const away = NO_WAY_IN.has(error.code);
        // What a mail server says about one email can carry an address, so only its number is logged.
        this.#log(`enquiry ${id} not sent (${error.code ?? error.name}${away ? `: ${String(error.message).slice(0, 160)}` : ` ${error.responseCode ?? ''}`})`);
        if (away) return;
        continue;
      }
      this.#open.delete(id);
      this.#wait = this.#firstWait;
      this.#log(`enquiry ${id} sent`);
      await this.#append('sent.jsonl', { id, at: new Date().toISOString() })
        .catch((error) => this.#log(`enquiry ${id} is sent, but that could not be written down (${error.code}); after a restart it goes out once more`));
    }
  }

  /** One line after the other, each on the disk before the promise resolves. */
  #append(name, line) {
    const write = this.#writing.then(async () => {
      const file = await open(join(this.#dir, name), 'a', 0o600);
      try {
        const start = this.#cut.has(name) ? '\n' : '';
        this.#cut.add(name);
        await file.appendFile(start + JSON.stringify(line) + '\n', 'utf8');
        await file.sync();
        this.#cut.delete(name);
      } finally {
        await file.close();
      }
    });
    this.#writing = write.catch(() => {});
    return write;
  }

  async #read(name) {
    const path = join(this.#dir, name);
    let text;
    try { text = await readFile(path, 'utf8'); } catch (error) { if (error.code === 'ENOENT') return []; throw error; }
    if (text && !text.endsWith('\n')) {
      // The power went off in the middle of a line: close it, or the next enquiry would be glued to it.
      const file = await open(path, 'a', 0o600);
      try { await file.appendFile('\n'); await file.sync(); } finally { await file.close(); }
    }
    return text.split('\n').flatMap((line, at) => {
      if (!line.trim()) return [];
      try { return [JSON.parse(line)]; } catch { this.#log(`${name}, line ${at + 1} cannot be read; it stays in the file`); return []; }
    });
  }
}
