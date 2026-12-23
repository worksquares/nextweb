// Asks every address of the old site, as it was written and in small letters, with and without the slash at its end,
// and shows where it lands.
//
//   node scripts/check-old-addresses.mjs                          the pages in dist, through scripts/stand-in.mjs
//   node scripts/check-old-addresses.mjs http://127.0.0.1:4201    a running container
//   --unbuilt    a target page that doesn't exist yet is listed and is no failure
//   --all        one line for every address, not only for those that go wrong
//   --table      the list as a table in Markdown
//
// The list is nginx/old-addresses.map. When the old site is in the history of this repository, its pages and its
// sitemap are read from there as well, so that none can be forgotten.
import { execFileSync } from 'node:child_process';
import { readMap, standIn } from './stand-in.mjs';

const OLD_SITE = '49b0ac8';
const LEGAL = ['/legal/Terms', '/legal/Privacy', '/legal/RefundPolicy', '/legal/CookiePolicy', '/legal/GDPR'];
const flags = new Set(process.argv.slice(2).filter((a) => a.startsWith('--')));
let base = process.argv.slice(2).find((a) => !a.startsWith('--'));

const git = (...args) => { try { return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return ''; } };
/** What the old site had: a page for every file, and the addresses it told the search engines. */
function oldSite() {
  const pages = git('ls-tree', '-r', '--name-only', OLD_SITE, '--', 'pages').split('\n').filter(Boolean)
    .filter((f) => !/^pages\/(api\/|_app|404)/.test(f))
    .map((f) => f.replace(/^pages/, '').replace(/\.\w+$/, '').replace(/\/index$/, '') || '/');
  const sitemap = [...git('show', `${OLD_SITE}:public/sitemap.xml`).matchAll(/<loc>https?:\/\/[^/<]+([^<]*)<\/loc>/g)].map(([, path]) => path.replace(/(.)\/$/, '$1'));
  return { pages, sitemap };
}

const problems = [];
const rules = readMap();
const target = new Map();
for (const { from, to } of rules) {
  if (target.has(from.toLowerCase())) problems.push(`${from} stands in the list twice (nginx would not start)`);
  target.set(from.toLowerCase(), to);
}
for (const { from, to } of rules) if (target.has(to.replace(/(.)\/$/, '$1').toLowerCase())) problems.push(`${from} leads to ${to}, which is an old address itself`);
for (const page of LEGAL) if (target.has(page.toLowerCase())) problems.push(`${page} is a page and must not stand in the list`);

const { pages, sitemap } = oldSite();
const expected = (path) => path === '/' ? '/' : target.get(path.toLowerCase()) ?? (LEGAL.find((p) => p.toLowerCase() === path.toLowerCase()) ?? '') + (LEGAL.some((p) => p.toLowerCase() === path.toLowerCase()) ? '/' : '');
const addresses = [...new Set([...pages, ...sitemap, ...rules.map((r) => r.from), ...LEGAL])];
for (const address of addresses) if (!expected(address)) problems.push(`${address} was a page of the old site and leads nowhere`);

let server;
if (!base) {
  server = standIn();
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  base = `http://127.0.0.1:${server.address().port}`;
}

const waysToWrite = (address) => address === '/' ? ['/'] : [...new Set([address, address.toLowerCase()].flatMap((a) => [a, `${a}/`]))];
const unbuilt = new Map();
const seen = new Map();
async function status(path) {
  if (!seen.has(path)) seen.set(path, await fetch(base + path, { redirect: 'manual' }).then(async (r) => { await r.arrayBuffer(); return { status: r.status, location: r.headers.get('location') }; }));
  return seen.get(path);
}

let asked = 0;
const table = [];
for (const address of addresses.sort((a, b) => a.localeCompare(b))) {
  const want = expected(address);
  if (!want) continue;
  for (const way of waysToWrite(address)) {
    asked++;
    const steps = [];
    let at = way, answer = await status(at);
    while ([301, 302, 307, 308].includes(answer.status) && steps.length < 5) {
      const next = new URL(answer.location, base);
      if (next.origin !== new URL(base).origin) { problems.push(`${way} leaves the site for ${next.href}`); break; }
      if (answer.status !== 301) problems.push(`${way} answers ${answer.status}, not 301`);
      steps.push(answer.status);
      at = next.pathname;
      answer = await status(at);
    }
    const right = at === want;
    if (!right) problems.push(`${way} lands at ${at} (${answer.status}) and should land at ${want}`);
    else if (answer.status === 404 && flags.has('--unbuilt')) unbuilt.set(at, (unbuilt.get(at) ?? 0) + 1);
    else if (answer.status !== 200) problems.push(`${way} lands at ${at}, which answers ${answer.status}`);
    if (steps.length > 1) problems.push(`${way} needs ${steps.length} steps`);
    if (flags.has('--all')) console.log(`${right ? 'ok ' : 'BAD'}  ${way.padEnd(48)} ${steps.join(' ').padEnd(4)} ${at}  ${answer.status}`);
  }
  table.push([address, want]);
}

// What was never an address of ours says so, and is not led anywhere.
for (const way of ['/no-such-page', '/no-such-page/', '/blog/no-such-article', '/legal/no-such-text/']) {
  const answer = await status(way);
  if (answer.status !== 404) problems.push(`${way} answers ${answer.status}, not 404`);
}
server?.close();

if (flags.has('--table')) {
  const to = new Map();
  for (const [from, where] of table) to.set(where, [...(to.get(where) ?? []), from]);
  for (const [where, from] of to) console.log(`| \`${where}\` | ${from.length} | ${from.map((f) => `\`${f}\``).join(', ')} |`);
}
console.log(`${pages.length} old pages, ${sitemap.length} addresses of the old sitemap, ${addresses.length} different ones in all; asked in ${asked} ways at ${base}`);
for (const [page, count] of unbuilt) console.log(`not built yet: ${page} (${count} ways lead there)`);
for (const problem of problems) console.log(`WRONG: ${problem}`);
console.log(problems.length ? `${problems.length} go wrong` : 'every old address leads to the right page');
process.exit(problems.length ? 1 : 0);
