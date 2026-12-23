// Answers POST /api/contact, the address the contact form posts to.
//
// The form is a plain one, so the answer is the address of the next page:
//   /contact/sent/                  the enquiry is safe on the disk
//   /contact/not-sent/#fields       something is missing; the browser's way back keeps what was written
//   /contact/not-sent/#too-many     more than a person sends in an hour
//   /contact/not-sent/#our-side     neither the disk nor the mail server took it
// A page that asks with "Accept: application/json" gets { ok, reason?, fields? } instead.
import { createServer } from 'node:http';
import { isIP } from 'node:net';

export const ABOUT = ['I don’t know yet', 'Custom AI training', 'An AI agent', 'DataSquares', 'Something else'];

const BODY_LIMIT = 64 * 1024;
const HOUR = 60 * 60 * 1000;
const EMAIL = /^[^\s@<>"(),:;\\[\]]+@[^\s@<>"(),:;\\[\]]+\.[^\s@.<>"(),:;\\[\]]{2,}$/;

/** One line: no line breaks, no control characters, single blanks. */
const line = (value) => String(value ?? '').replace(/[\s\p{Cc}\p{Zl}\p{Zp}]+/gu, ' ').trim();
/** Several lines: line breaks and tabs stay. */
const lines = (value) => String(value ?? '').replace(/\r\n?/g, '\n').replace(/[^\P{Cc}\n\t]/gu, '').trim();

/** What was written, tidied, and the names of the fields that will not do. */
export function readEnquiry(form) {
  const enquiry = {
    name: line(form.get('name')),
    email: line(form.get('email')),
    company: line(form.get('company')),
    about: line(form.get('about')),
    programs: line(form.get('programs')),
    message: lines(form.get('message')),
  };
  if (!ABOUT.includes(enquiry.about)) enquiry.about = 'Something else';
  const wrong = [];
  if (!enquiry.name || enquiry.name.length > 120) wrong.push('name');
  if (enquiry.email.length > 200 || !EMAIL.test(enquiry.email)) wrong.push('email');
  if (!enquiry.company || enquiry.company.length > 160) wrong.push('company');
  if (enquiry.programs.length > 300) wrong.push('programs');
  if (!enquiry.message || enquiry.message.length > 10_000) wrong.push('message');
  return { enquiry, wrong };
}

/**
 * The visitor's address as the proxy in front of the container saw it: X-Real-IP, else the last entry of
 * X-Forwarded-For, which that proxy appended itself. Whatever stands further left was written by the visitor.
 */
function visitor(headers) {
  const real = String(headers['x-real-ip'] ?? '').trim();
  if (isIP(real)) return real;
  const last = String(headers['x-forwarded-for'] ?? '').split(',').pop().trim();
  return isIP(last) ? last : null;
}

/**
 * Counts in memory only, and forgets an address an hour after its last enquiry: the privacy statement says so.
 * No address is ever written down. Visitors without one share a larger limit.
 */
export function limiter({ perVisitor, perHourUnknown }, now = Date.now, later = setTimeout) {
  const times = new Map();
  const forget = () => { for (const [key, list] of times) if (list.at(-1) <= now() - HOUR) times.delete(key); };
  const free = (address) => {
    const key = address ?? 'unknown';
    const recent = (times.get(key) ?? []).filter((t) => t > now() - HOUR);
    if (recent.length >= (address ? perVisitor : perHourUnknown)) return false;
    times.set(key, [...recent, now()]);
    later(forget, HOUR)?.unref?.();
    return true;
  };
  free.remembers = () => times.size;
  return free;
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    const parts = [];
    let size = 0;
    request.on('data', (part) => {
      size += part.length;
      if (size <= BODY_LIMIT) parts.push(part);
    });
    request.on('end', () => resolve(size > BODY_LIMIT ? null : Buffer.concat(parts).toString('utf8')));
    request.on('error', reject);
  });
}

export function contactServer({ enquiries, log = console.log, perVisitor = 5, perHourUnknown = 120, now = Date.now }) {
  const free = limiter({ perVisitor, perHourUnknown }, now);

  async function contact(request, answer) {
    const json = String(request.headers.accept ?? '').includes('application/json');
    const say = (ok, { status = 200, reason, fields } = {}) => {
      if (json) {
        answer.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
        answer.end(JSON.stringify({ ok, reason, fields }));
      } else {
        answer.writeHead(303, { location: ok ? '/contact/sent/' : `/contact/not-sent/#${reason}`, 'cache-control': 'no-store' });
        answer.end();
      }
    };

    // Another website has no business filling in our form.
    if (request.headers['sec-fetch-site'] === 'cross-site') { request.resume(); answer.writeHead(403).end(); return; }

    const body = await readBody(request);
    if (body === null) return say(false, { status: 413, reason: 'fields', fields: ['message'] });
    if (!/^application\/x-www-form-urlencoded\b/i.test(request.headers['content-type'] ?? '')) { answer.writeHead(415).end(); return; }

    const form = new URLSearchParams(body);
    const { enquiry, wrong } = readEnquiry(form);
    if (line(form.get('website'))) {
      // Only a robot sees this field. It is told that all is well; a person whose browser filled it in can be found again.
      await enquiries.keepRobot(enquiry).catch((error) => log(`a robot's enquiry could not be kept (${error.code})`));
      return say(true);
    }
    if (wrong.length) return say(false, { status: 422, reason: 'fields', fields: wrong });
    if (!free(visitor(request.headers))) return say(false, { status: 429, reason: 'too-many' });

    try {
      await enquiries.keep(enquiry);
    } catch (error) {
      log(`an enquiry could not be written to the disk (${error.code ?? error.name}); sending it at once`);
      try { await enquiries.sendUnkept(enquiry); } catch (second) {
        log(`and it could not be sent either (${second.code ?? second.name}); the visitor was told so`);
        return say(false, { status: 503, reason: 'our-side' });
      }
    }
    return say(true);
  }

  const server = createServer((request, answer) => {
    const path = request.url.split('?')[0];
    if (path === '/health') {
      answer.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      answer.end(JSON.stringify({ ok: true, sends: enquiries.sends, waiting: enquiries.waiting }));
      return;
    }
    if (path !== '/api/contact') { request.resume(); answer.writeHead(404).end(); return; }
    if (request.method !== 'POST') { request.resume(); answer.writeHead(303, { location: '/contact/' }).end(); return; }
    contact(request, answer).catch((error) => {
      log(`the service failed (${error.code ?? error.name})`);
      if (!answer.headersSent) answer.writeHead(303, { location: '/contact/not-sent/#our-side' });
      answer.end();
    });
  });
  server.headersTimeout = 10_000;
  server.requestTimeout = 20_000;
  server.maxConnections = 200;
  return server;
}
