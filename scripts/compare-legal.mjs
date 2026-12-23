// Compares the legal texts of two copies of the site, word for word.
//
//   node scripts/compare-legal.mjs <old> <new>
//
// Each side is an address (https://digisquares.com) or a folder with the finished pages (dist). Only the text counts:
// from the first heading to the end of the page's own part, with one blank for every run of white space. Fixed blanks,
// dashes, quotation marks and spelling mistakes are part of the text. The targets of the links are compared as well.
// Ends with 1 when a single character differs.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const LEGAL = ['Terms', 'Privacy', 'RefundPolicy', 'CookiePolicy', 'GDPR'];

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };
const decode = (text) => text.replace(/&(?:#x([0-9a-f]+)|#(\d+)|([a-z]+));/gi, (all, hex, dec, name) => {
  if (hex) return String.fromCodePoint(parseInt(hex, 16));
  if (dec) return String.fromCodePoint(Number(dec));
  if (!(name in NAMED)) throw new Error(`Unknown character name ${all}`);
  return NAMED[name];
});

/** The page's own part: from the first heading to the contact button, the footer or the end of the main part. */
export function ownPart(html) {
  const from = html.indexOf('<h1');
  if (from < 0) throw new Error('No heading on the page');
  const ends = ['<a href="/contact/ContactUs/"', '</main>', '<footer', '</body>'].map((mark) => html.indexOf(mark, from)).filter((at) => at > 0);
  return html.slice(from, Math.min(...ends)).replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '');
}

export function textOf(html) {
  const inline = /<\/?(?:a|b|strong|i|em|span|sup|sub|code|small)\b[^>]*>/gi;
  return decode(ownPart(html).replace(inline, '').replace(/<[^>]+>/g, ' ')).replace(/[ \t\r\n\f]+/g, ' ').trim();
}

export const linksOf = (html) => [...ownPart(html).matchAll(/<a\b[^>]*\bhref="([^"]*)"/g)].map(([, href]) => decode(href));

async function page(side, name) {
  if (/^https?:/.test(side)) {
    const answer = await fetch(new URL(`/legal/${name}/`, side));
    if (!answer.ok) throw new Error(`${side}/legal/${name}/ answers ${answer.status}`);
    return answer.text();
  }
  return readFile(join(side, 'legal', name, 'index.html'), 'utf8');
}

export async function compare(oldSide, newSide) {
  const rows = [];
  for (const name of LEGAL) {
    const [a, b] = await Promise.all([page(oldSide, name), page(newSide, name)]);
    const before = textOf(a), after = textOf(b);
    let at = 0;
    while (at < before.length && before[at] === after[at]) at++;
    const links = linksOf(a).join('\n') === linksOf(b).join('\n');
    rows.push({
      name, same: before === after, links, linkCount: linksOf(a).length,
      words: before.split(' ').length, characters: before.length,
      print: createHash('sha256').update(after).digest('hex').slice(0, 16),
      difference: before === after ? null : { at, before: before.slice(Math.max(0, at - 40), at + 80), after: after.slice(Math.max(0, at - 40), at + 80) },
    });
  }
  return rows;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replaceAll('\\', '/').split('/').pop())) {
  const [, , oldSide, newSide] = process.argv;
  if (!oldSide || !newSide) { console.error('Use: node scripts/compare-legal.mjs <old address or folder> <new address or folder>'); process.exit(2); }
  const rows = await compare(oldSide, newSide);
  for (const r of rows) {
    console.log(`${r.same && r.links ? 'same     ' : 'DIFFERENT'}  /legal/${r.name}/  ${r.words} words, ${r.characters} characters, ${r.linkCount} links${r.links ? '' : ' (links differ)'}  sha256 ${r.print}`);
    if (r.difference) console.log(`  from character ${r.difference.at}\n  old: …${r.difference.before}…\n  new: …${r.difference.after}…`);
  }
  process.exit(rows.every((r) => r.same && r.links) ? 0 : 1);
}
