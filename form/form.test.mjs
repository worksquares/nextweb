// The promise of the contact form: an enquiry that was answered with "sent" is never lost.
// A small mail server of our own stands in for the real one; it can be away, say no, or hang up in the middle.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { appendFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { Enquiries } from './enquiries.mjs';
import { mailer } from './mail.mjs';
import { contactServer, limiter, readEnquiry } from './server.mjs';

const cleanUp = [];
after(async () => { for (const step of cleanUp.reverse()) await step(); });

const folder = async () => {
  const dir = await mkdtemp(join(tmpdir(), 'enquiries-'));
  cleanUp.push(() => rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }));
  return dir;
};
const read = async (dir, name) => (await readFile(join(dir, name), 'utf8').catch(() => '')).split('\n').filter(Boolean).map((l) => JSON.parse(l));
const until = async (what, ms = 8000) => {
  const end = Date.now() + ms;
  for (;;) {
    const value = await what();
    if (value) return value;
    if (Date.now() > end) throw new Error('waited too long');
    await new Promise((done) => setTimeout(done, 15));
  }
};

/** A mail server for tests. mode: 'takes', 'says no' (to the email), 'hangs up' (after it has read the email). */
async function mailServer({ port = 0, mode = 'takes', login } = {}) {
  const state = { mode, emails: [], logins: [], connections: 0 };
  const sockets = new Set();
  const server = createServer((socket) => {
    state.connections++;
    sockets.add(socket);
    socket.on('close', () => sockets.delete(socket)).on('error', () => {});
    socket.setEncoding('utf8');
    socket.write('220 test\r\n');
    let buffer = '', data = false, to = [];
    socket.on('data', (part) => {
      buffer += part;
      for (;;) {
        if (data) {
          const end = buffer.indexOf('\r\n.\r\n');
          if (end < 0) return;
          const raw = buffer.slice(0, end);
          buffer = buffer.slice(end + 5);
          data = false;
          if (state.mode === 'hangs up') { socket.destroy(); return; }
          if (state.mode === 'says no') { socket.write('451 try again later\r\n'); continue; }
          state.emails.push({ raw, to });
          to = [];
          socket.write('250 taken\r\n');
          continue;
        }
        const end = buffer.indexOf('\r\n');
        if (end < 0) return;
        const command = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        if (/^EHLO/i.test(command)) socket.write(login ? '250-test\r\n250 AUTH PLAIN\r\n' : '250 test\r\n');
        else if (/^AUTH PLAIN /i.test(command)) {
          const said = Buffer.from(command.slice(11), 'base64').toString().split('\0').slice(1).join(':');
          state.logins.push(said);
          socket.write(said === login ? '235 welcome\r\n' : '535 no\r\n');
        } else if (/^RCPT TO:/i.test(command)) { to.push(command.slice(8).replace(/[<>]/g, '')); socket.write('250 ok\r\n'); }
        else if (/^DATA/i.test(command)) { data = true; socket.write('354 go on\r\n'); }
        else if (/^QUIT/i.test(command)) { socket.end('221 bye\r\n'); }
        else socket.write('250 ok\r\n');
      }
    });
  });
  await new Promise((done, fail) => server.once('error', fail).listen(port, '127.0.0.1', done));
  state.port = server.address().port;
  state.close = () => new Promise((done) => { for (const s of sockets) s.destroy(); server.close(done); });
  cleanUp.push(() => state.close().catch(() => {}));
  return state;
}
/** A port on which nobody answers. */
const deadPort = async () => { const s = await mailServer(); await s.close(); return s.port; };

/** The headers and the text of an email as a mail program shows them. */
function open(raw) {
  const cut = raw.indexOf('\r\n\r\n');
  const head = raw.slice(0, cut).replace(/\r\n[ \t]+/g, ' ');
  const headers = {};
  for (const l of head.split('\r\n')) { const at = l.indexOf(':'); (headers[l.slice(0, at).toLowerCase()] ??= []).push(l.slice(at + 1).trim()); }
  const words = (value) => value.replace(/\?=\s+=\?/g, '?==?').replace(/=\?utf-8\?([bq])\?([^?]*)\?=/gi, (_, kind, x) => kind.toLowerCase() === 'b'
    ? Buffer.from(x, 'base64').toString() : Buffer.from(x.replace(/_/g, ' ').replace(/=([0-9a-f]{2})/gi, (__, h) => String.fromCharCode(parseInt(h, 16))), 'latin1').toString());
  const how = (headers['content-transfer-encoding']?.[0] ?? '7bit').toLowerCase();
  const body = raw.slice(cut + 4);
  const text = how === 'base64' ? Buffer.from(body, 'base64').toString()
    : how === 'quoted-printable' ? Buffer.from(body.replace(/=\r\n/g, '').replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))), 'latin1').toString()
      : body;
  return { headers, subject: words(headers.subject[0]), replyTo: words(headers['reply-to'][0]), text: text.replace(/\r\n/g, '\n') };
}

const settings = (port, more = {}) => ({ SMTP_HOST: '127.0.0.1', SMTP_PORT: String(port), MAIL_FROM: 'website@example.com', MAIL_TO: 'inbox@example.com', ...more });
const filled = { name: 'Meena R.', email: 'meena@example.com', company: 'Example Pumps', about: 'An AI agent', message: 'Invoices. Forty a day.' };

/** The service in this process, with everything a test wants to look at. */
async function service({ dir, port, waitMs = 40, ...more } = {}) {
  dir ??= await folder();
  const said = [];
  const log = (l) => said.push(l);
  const enquiries = new Enquiries({ dir, send: port ? mailer(settings(port)) : null, log, firstWait: waitMs, longestWait: 200 });
  await enquiries.start();
  const server = contactServer({ enquiries, log, ...more });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const stop = async () => { server.closeAllConnections(); await new Promise((done) => server.close(done)); await enquiries.stop(); };
  cleanUp.push(() => stop().catch(() => {}));
  const base = `http://127.0.0.1:${server.address().port}`;
  return { dir, said, enquiries, base, stop, post: (fields = filled, headers = {}) => post(base, fields, headers) };
}
const post = (base, fields, headers = {}) => fetch(`${base}/api/contact`, { method: 'POST', redirect: 'manual', headers, body: new URLSearchParams(fields) });
const goesTo = (answer) => [answer.status, answer.headers.get('location')];

test('an enquiry is written to the disk, answered, and sent', async () => {
  const mail = await mailServer();
  const s = await service({ port: mail.port });
  assert.deepEqual(goesTo(await s.post()), [303, '/contact/sent/']);
  const [kept] = await read(s.dir, 'enquiries.jsonl');
  assert.equal(kept.message, filled.message);
  await until(() => mail.emails.length === 1);
  const email = open(mail.emails[0].raw);
  assert.deepEqual(mail.emails[0].to, ['inbox@example.com']);
  assert.equal(email.subject, 'Enquiry: An AI agent, Example Pumps');
  assert.match(email.replyTo, /Meena R\..*<meena@example\.com>/);
  assert.match(email.text, /Invoices\. Forty a day\./);
  await until(async () => (await read(s.dir, 'sent.jsonl')).length === 1);
  assert.equal(s.enquiries.waiting, 0);
});

test('it is on the disk before the mail server hears of it', async () => {
  const dir = await folder();
  let onDisk = null;
  const enquiries = new Enquiries({ dir, log: () => {}, send: async (e) => { onDisk = (await read(dir, 'enquiries.jsonl')).some((l) => l.id === e.id); } });
  await enquiries.start();
  await enquiries.keep(filled);
  await until(() => onDisk !== null);
  assert.equal(onDisk, true);
  await enquiries.stop();
});

test('the mail server is away: the visitor is answered at once, the email goes out when it is back, and only once', async () => {
  const port = await deadPort();
  const s = await service({ port });
  assert.deepEqual(goesTo(await s.post()), [303, '/contact/sent/']);
  assert.deepEqual(goesTo(await s.post({ ...filled, name: 'Second' })), [303, '/contact/sent/']);
  await until(() => s.said.some((l) => l.includes('not sent')));
  assert.equal((await read(s.dir, 'enquiries.jsonl')).length, 2);
  assert.equal((await read(s.dir, 'sent.jsonl')).length, 0);
  const mail = await mailServer({ port });
  await until(async () => (await read(s.dir, 'sent.jsonl')).length === 2);
  await new Promise((done) => setTimeout(done, 300));
  assert.equal(mail.emails.length, 2);
});

test('the mail server hangs up in the middle or says no: tried again until it takes the email', async () => {
  for (const mode of ['hangs up', 'says no']) {
    const mail = await mailServer({ mode });
    const s = await service({ port: mail.port });
    await s.post();
    await until(() => mail.connections >= 2);
    assert.equal((await read(s.dir, 'sent.jsonl')).length, 0, mode);
    mail.mode = 'takes';
    await until(async () => (await read(s.dir, 'sent.jsonl')).length === 1);
    assert.equal(mail.emails.length, 1, mode);
  }
});

test('killed in the moment after the answer: the enquiry goes out after the next start, and only once', async () => {
  const dir = await folder();
  const port = await deadPort();
  const start = async () => {
    const child = spawn(process.execPath, [fileURLToPath(new URL('./start.mjs', import.meta.url))], {
      env: { ...process.env, ...settings(port), ENQUIRIES_DIR: dir, FORM_PORT: '0', FORM_FIRST_WAIT_MS: '50' }, stdio: ['ignore', 'pipe', 'inherit'],
    });
    cleanUp.push(() => { child.kill('SIGKILL'); });
    let out = '';
    child.stdout.on('data', (d) => { out += d; });
    const at = await until(() => /ready on port (\d+)/.exec(out)?.[1]);
    return { child, base: `http://127.0.0.1:${at}`, gone: new Promise((done) => child.once('exit', done)) };
  };
  const first = await start();
  assert.deepEqual(goesTo(await post(first.base, { ...filled, message: 'Written before the crash' })), [303, '/contact/sent/']);
  first.child.kill('SIGKILL');
  await first.gone;
  assert.equal((await read(dir, 'enquiries.jsonl')).length, 1);

  const mail = await mailServer({ port });
  const second = await start();
  await until(() => mail.emails.length === 1);
  assert.match(open(mail.emails[0].raw).text, /Written before the crash/);
  await until(async () => (await read(dir, 'sent.jsonl')).length === 1);
  second.child.kill('SIGKILL');
  await second.gone;

  await start();
  await new Promise((done) => setTimeout(done, 400));
  assert.equal(mail.emails.length, 1);
});

test('no mail settings: kept, and sent as soon as there are some', async () => {
  const s = await service();
  assert.deepEqual(goesTo(await s.post()), [303, '/contact/sent/']);
  assert.ok(s.said.some((l) => l.includes('no mail settings')));
  assert.deepEqual(await (await fetch(`${s.base}/health`)).json(), { ok: true, sends: false, waiting: 1 });
  await s.stop();
  const mail = await mailServer();
  await service({ dir: s.dir, port: mail.port });
  await until(() => mail.emails.length === 1);
});

test('a line cut off by a power failure spoils neither the one before nor the one after', async () => {
  const dir = await folder();
  await writeFile(join(dir, 'enquiries.jsonl'), JSON.stringify({ id: 'a', at: '2027-01-02T03:04:05.000Z', ...filled }) + '\n{"id":"b","at":"2027-01-0');
  const mail = await mailServer();
  const s = await service({ dir, port: mail.port });
  await until(() => mail.emails.length === 1);
  await s.post({ ...filled, message: 'After the cut' });
  await until(() => mail.emails.length === 2);
  const raw = await readFile(join(dir, 'enquiries.jsonl'), 'utf8');
  assert.equal(raw.trim().split('\n').length, 3);
  assert.match(JSON.parse(raw.trim().split('\n')[2]).message, /After the cut/);
});

test('the disk refuses: sent at once instead; when the mail server is away too, the visitor is told the truth', async () => {
  const mail = await mailServer();
  const s = await service({ port: mail.port });
  s.enquiries.keep = async () => { throw Object.assign(new Error('full'), { code: 'ENOSPC' }); };
  assert.deepEqual(goesTo(await s.post()), [303, '/contact/sent/']);
  assert.equal(mail.emails.length, 1);
  await mail.close();
  assert.deepEqual(goesTo(await s.post()), [303, '/contact/not-sent/#our-side']);
});

test('what is missing or wrong is named, and nothing is kept', async () => {
  const s = await service();
  for (const [field, value] of [['name', ' '], ['email', 'meena@example'], ['email', 'a b@example.com'], ['company', ''], ['message', '\n\n'], ['message', 'x'.repeat(10_001)]]) {
    const answer = await s.post({ ...filled, [field]: value }, { accept: 'application/json' });
    assert.equal(answer.status, 422);
    assert.deepEqual(await answer.json(), { ok: false, reason: 'fields', fields: [field] });
  }
  assert.deepEqual(goesTo(await s.post({ ...filled, email: '' })), [303, '/contact/not-sent/#fields']);
  assert.equal((await read(s.dir, 'enquiries.jsonl')).length, 0);
});

test('a robot that fills in the hidden field is told all is well; nobody is mailed, and it can be looked up', async () => {
  const mail = await mailServer();
  const s = await service({ port: mail.port });
  assert.deepEqual(goesTo(await s.post({ ...filled, website: 'https://spam.example' })), [303, '/contact/sent/']);
  assert.equal((await read(s.dir, 'robots.jsonl')).length, 1);
  assert.equal((await read(s.dir, 'enquiries.jsonl')).length, 0);
  assert.equal(mail.connections, 0);
});

test('five an hour for a visitor, counted by the address the proxy gives, never by what the visitor writes there', async () => {
  let time = 0;
  const s = await service({ now: () => time });
  const from = (real, forwarded) => s.post(filled, { ...(real ? { 'x-real-ip': real } : {}), ...(forwarded ? { 'x-forwarded-for': forwarded } : {}) });
  for (let i = 0; i < 5; i++) assert.deepEqual(goesTo(await from('203.0.113.7', `198.51.100.${i}`)), [303, '/contact/sent/']);
  assert.deepEqual(goesTo(await from('203.0.113.7', '198.51.100.99')), [303, '/contact/not-sent/#too-many']);
  for (let i = 0; i < 5; i++) assert.deepEqual(goesTo(await from(null, `198.51.100.${i}, 203.0.113.8`)), [303, '/contact/sent/']);
  assert.deepEqual(goesTo(await from(null, '198.51.100.98, 203.0.113.8')), [303, '/contact/not-sent/#too-many'], 'without X-Real-IP the entry the proxy added counts, the last one');
  time += 60 * 60 * 1000 + 1;
  assert.deepEqual(goesTo(await from('203.0.113.7')), [303, '/contact/sent/']);
  for (let i = 0; i < 20; i++) assert.deepEqual(goesTo(await from(null)), [303, '/contact/sent/'], 'without an address nobody is shut out after five');
});

test('an address is forgotten an hour after its last enquiry', () => {
  let time = 0;
  const waiting = [];
  const free = limiter({ perVisitor: 2, perHourUnknown: 9 }, () => time, (what, ms) => { waiting.push({ what, at: time + ms }); });
  const pass = (ms) => { time += ms; for (const step of waiting.filter((w) => w.at <= time)) step.what(); };
  const minute = 60 * 1000;
  assert.equal(free('203.0.113.7'), true);
  pass(30 * minute);
  assert.equal(free('203.0.113.7'), true);
  assert.equal(free('203.0.113.7'), false);
  pass(30 * minute);
  assert.equal(free.remembers(), 1, 'the second enquiry is only half an hour old');
  pass(30 * minute);
  assert.equal(free.remembers(), 0);
});

test('letters of every script arrive, and nobody can write a header of his own', async () => {
  const mail = await mailServer();
  const s = await service({ port: mail.port });
  await s.post({ name: 'மீனா\r\nBcc: everybody@example.com', email: 'meena@example.com', company: 'Müller & Söhne\nX-Spam: no', about: 'made up', message: 'நன்றி.\r\nGrüße aus Köln\r\n.\r\nstill the same email' });
  await until(() => mail.emails.length === 1);
  const email = open(mail.emails[0].raw);
  assert.equal(email.headers.bcc, undefined);
  assert.equal(email.headers['x-spam'], undefined);
  assert.equal(email.subject, 'Enquiry: Something else, Müller & Söhne X-Spam: no');
  assert.match(email.replyTo, /மீனா Bcc: everybody@example\.com/);
  assert.match(email.text, /நன்றி\.\nGrüße aus Köln\n\.\.?\nstill the same email/);
  assert.deepEqual(mail.emails[0].to, ['inbox@example.com']);
});

test('it logs in with the name and password it was given; a wrong one keeps the enquiry waiting', async () => {
  const mail = await mailServer({ login: 'website:secret' });
  const dir = await folder();
  const right = new Enquiries({ dir, log: () => {}, send: mailer(settings(mail.port, { SMTP_USER: 'website', SMTP_PASS: 'secret' })) });
  await right.start();
  await right.keep(filled);
  await until(() => mail.emails.length === 1);
  await right.stop();
  const said = [];
  const wrong = new Enquiries({ dir, log: (l) => said.push(l), firstWait: 10_000, send: mailer(settings(mail.port, { SMTP_USER: 'website', SMTP_PASS: 'wrong' })) });
  await wrong.start();
  await wrong.keep(filled);
  await until(() => said.some((l) => l.includes('EAUTH')));
  assert.equal(wrong.waiting, 1);
  assert.ok(!said.join('\n').includes('secret') && !said.join('\n').includes(filled.email), 'neither passwords nor visitors in the log');
  await wrong.stop();
});

test('only this address, only a form, only from our own pages, only of a sensible size', async () => {
  const s = await service();
  assert.deepEqual(goesTo(await fetch(`${s.base}/api/contact`, { redirect: 'manual' })), [303, '/contact/']);
  assert.equal((await fetch(`${s.base}/anything`)).status, 404);
  assert.equal((await fetch(`${s.base}/api/contact`, { method: 'POST', body: '{}', headers: { 'content-type': 'application/json' } })).status, 415);
  assert.equal((await s.post(filled, { 'sec-fetch-site': 'cross-site' })).status, 403);
  assert.deepEqual(goesTo(await s.post({ ...filled, message: 'x'.repeat(70_000) })), [303, '/contact/not-sent/#fields']);
  assert.equal((await read(s.dir, 'enquiries.jsonl')).length, 0);
});

test('a broken line in the file is left where it is and does not stop the rest', async () => {
  const dir = await folder();
  await writeFile(join(dir, 'enquiries.jsonl'), 'not json\n');
  await appendFile(join(dir, 'enquiries.jsonl'), JSON.stringify({ id: 'c', at: '2027-01-02T03:04:05.000Z', ...filled }) + '\n');
  const mail = await mailServer();
  const s = await service({ dir, port: mail.port });
  await until(() => mail.emails.length === 1);
  assert.ok(s.said.some((l) => l.includes('line 1 cannot be read')));
  assert.match(await readFile(join(dir, 'enquiries.jsonl'), 'utf8'), /^not json\n/);
});

test('an unknown subject becomes "Something else" and does not cost the enquiry', () => {
  const { enquiry, wrong } = readEnquiry(new URLSearchParams({ ...filled, about: '<b>' }));
  assert.equal(enquiry.about, 'Something else');
  assert.deepEqual(wrong, []);
});

test('the programs somebody works with are kept and sent; an empty field leaves no line in the email', async () => {
  const mail = await mailServer();
  const s = await service({ port: mail.port });
  await s.post({ ...filled, programs: ' Tally,\n our own order book ' });
  await until(() => mail.emails.length === 1);
  assert.equal((await read(s.dir, 'enquiries.jsonl'))[0].programs, 'Tally, our own order book');
  assert.match(open(mail.emails[0].raw).text, /^Programs: Tally, our own order book$/m);
  await s.post();
  await until(() => mail.emails.length === 2);
  assert.doesNotMatch(open(mail.emails[1].raw).text, /Programs/);
  assert.deepEqual(readEnquiry(new URLSearchParams({ ...filled, programs: 'x'.repeat(301) })).wrong, ['programs']);
});
