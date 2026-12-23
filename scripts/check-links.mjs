// Reads every finished page and asks whether what it points to is there.
//
//   node scripts/check-links.mjs [folder, default dist]
//
// Every link, picture, film, script and typeface; every place on a page a link jumps to (#...); the title, the description, the
// one main heading, the address for the search engines, the picture that is shown when somebody shares the page, the words that
// stand for a picture; the sitemap against the pages there are. An address of the old site counts as wrong: a page of ours links
// to where it leads. Ends with 1 when something is wrong. Nothing is asked of other websites; their addresses are listed.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readMap } from './stand-in.mjs';

const DIST = process.argv[2] ?? fileURLToPath(new URL('../dist', import.meta.url)), SITE = 'https://digisquares.com';
const walk = (dir) => readdirSync(dir).flatMap((name) => { const path = join(dir, name); return statSync(path).isDirectory() ? walk(path) : [path]; });
const decode = (text) => text.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'");
// The proof files of the search engines are not pages. The legal texts stand word for word as they were agreed, with their links.
const PROOF = /^(google[0-9a-f]+|BingSiteAuth)\./, AGREED = /^\/legal\//;
const files = walk(DIST).filter((f) => !PROOF.test(relative(DIST, f))), pages = new Map(), wrong = [], outside = new Map(), old = new Set(readMap().map((r) => r.from.toLowerCase()));
for (const file of files.filter((f) => f.endsWith('.html'))) {
  const at = '/' + relative(DIST, file).replaceAll('\\', '/').replace(/(^|\/)index\.html$/, '$1');
  const html = readFileSync(file, 'utf8');
  pages.set(at, { html, ids: new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => decode(m[1]))) });
}
const isThere = (path) => (pages.has(path) ? 'page' : !path.endsWith('/') && existsSync(join(DIST, decodeURIComponent(path))) && statSync(join(DIST, decodeURIComponent(path))).isFile() ? 'file' : null);

let asked = 0;
function follow(from, target) {
  asked++;
  if (/^(mailto|tel|data):/.test(target)) return;
  const url = new URL(target, SITE + from);
  if (url.origin !== SITE) { if (url.protocol !== 'https:' && !AGREED.test(from)) wrong.push(`${from}: ${target} is not https`); outside.set(url.href, [...(outside.get(url.href) ?? []), from]); return; }
  if (url.pathname === '/api/contact') return;
  if (!isThere(url.pathname) && AGREED.test(from) && old.has(url.pathname.replace(/(.)\/$/, '$1').toLowerCase())) return;
  if (!isThere(url.pathname)) return wrong.push(`${from}: ${target} leads nowhere${old.has(url.pathname.replace(/(.)\/$/, '$1').toLowerCase()) ? ' but through the list of old addresses' : ''}`);
  if (url.hash.length > 1 && !url.hash.includes('=') && !pages.get(url.pathname)?.ids.has(decodeURIComponent(url.hash.slice(1)))) wrong.push(`${from}: there is no ${url.hash} on ${url.pathname}`);
}

const titles = new Map(), words = new Map();
for (const [at, { html, ids }] of pages) {
  const body = html.replace(/<script\b(?![^>]*\ssrc=)[^>]*>[\s\S]*?<\/script>/g, '').replace(/<!--[\s\S]*?-->/g, '');
  for (const [, name, value] of body.matchAll(/\s(href|src|action|poster)="([^"]*)"/g)) value ? follow(at, decode(value)) : wrong.push(`${at}: an empty ${name}`);
  for (const [, value] of body.matchAll(/\s(?:srcset|imagesrcset)="([^"]*)"/g)) for (const part of decode(value).split(/,\s+/)) follow(at, part.trim().split(/\s+/)[0]);
  for (const m of decode(body).matchAll(/url\(['"]?(\/[^)'"]+)/g)) follow(at, m[1]);
  for (const m of decode(body).matchAll(/data-film="(\{.*?\})"\s/g)) for (const [, path] of m[1].matchAll(/":"(\/[^"]+)"/g)) follow(at, path);
  const one = (what, pattern) => { const found = [...body.matchAll(pattern)].map((m) => decode(m[1])); if (found.length !== 1) wrong.push(`${at}: ${found.length} × ${what}`); return found[0] ?? ''; };
  const hidden = /<meta name="robots" content="noindex"/.test(body), title = one('title', /<title>([^<]*)<\/title>/g), text = one('description', /<meta name="description" content="([^"]*)"/g);
  one('main heading', /<h1\b[^>]*>([\s\S]*?)<\/h1>/g);
  if (title.length > 65) wrong.push(`${at}: the title has ${title.length} characters, search engines show about 60`);
  if (!hidden) {
    if (text.length < 40 || text.length > 215) wrong.push(`${at}: the description has ${text.length} characters`);
    const canonical = one('address for search engines', /<link rel="canonical" href="([^"]*)"/g);
    if (canonical !== SITE + at) wrong.push(`${at}: it tells the search engines ${canonical}`);
    const picture = one('picture for sharing', /<meta property="og:image" content="([^"]*)"/g);
    if (picture) follow(at, picture);
    for (const [seen, what] of [[titles, title], [words, text]]) seen.set(what, [...(seen.get(what) ?? []), at]);
  }
  for (const [tag] of body.matchAll(/<img\b[^>]*>/g)) if (!/\salt=/.test(tag)) wrong.push(`${at}: a picture without words: ${tag.slice(0, 90)}`);
  const all = [...body.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  for (const id of new Set(all)) if (all.filter((x) => x === id).length > 1) wrong.push(`${at}: the id "${id}" is there twice`);
  for (const [, id] of body.matchAll(/<label\b[^>]*\sfor="([^"]+)"/g)) if (!ids.has(id)) wrong.push(`${at}: a label for "${id}", which isn't there`);
}
for (const list of [titles, words]) for (const [what, at] of list) if (at.length > 1) wrong.push(`${at.join(', ')} have the same words: ${what}`);

const inMap = [...readFileSync(join(DIST, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
for (const page of inMap) if (!pages.has(page)) wrong.push(`sitemap.xml: ${page} isn't there`);
for (const [at, { html }] of pages) if (!inMap.includes(at) && !/content="noindex"/.test(html)) wrong.push(`sitemap.xml: ${at} is missing`);
const linked = new Set([...pages].flatMap(([at, { html }]) => [...html.matchAll(/<a\b[^>]*\shref="([^"#]*)/g)].map((m) => m[1] || at).filter((to) => to !== at)));
for (const at of inMap) if (!linked.has(at)) wrong.push(`${at}: no page links to it`);

console.log(`${pages.size} pages, ${asked} addresses in them; ${inMap.length} pages in the sitemap`);
for (const [href, from] of outside) console.log(`outside: ${href} (${new Set(from).size} pages)`);
for (const problem of [...new Set(wrong)]) console.log(`WRONG: ${problem}`);
console.log(wrong.length ? `${new Set(wrong).size} go wrong` : 'every link leads somewhere');
process.exit(wrong.length ? 1 : 0);
