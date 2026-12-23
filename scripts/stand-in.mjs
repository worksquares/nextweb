// Stands in for the web server where there is none: serves the finished pages in dist and applies the forwarding
// rules exactly as they are written in nginx/site.conf and nginx/old-addresses.map. The real test is the container:
// node scripts/check-old-addresses.mjs http://127.0.0.1:4201
//
//   node scripts/stand-in.mjs [port] [port of the form's service]
import { createServer, request as ask } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.avif': 'image/avif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.webm': 'video/webm', '.mp4': 'video/mp4' };

/** The list as nginx reads it: "address" "target"; one a line, # for remarks. */
export function readMap(file = join(ROOT, 'nginx/old-addresses.map')) {
  const list = [];
  for (const [at, line] of readFileSync(file, 'utf8').split(/\r?\n/).entries()) {
    if (!line.trim() || line.startsWith('#')) continue;
    const [, from, to] = /^"(\/[^"]*)"\s+"(\/[^"]*)";$/.exec(line) ?? [];
    if (!from) throw new Error(`old-addresses.map, line ${at + 1} is not a rule: ${line}`);
    list.push({ from, to });
  }
  return list;
}

/** The rules of site.conf that forward, read from the file itself. */
function readRules(file = join(ROOT, 'nginx/site.conf')) {
  const conf = readFileSync(file, 'utf8');
  const bare = /"~(\^\(\?<front>[^"]+)"\s+\$front;/.exec(conf);
  if (!bare) throw new Error('site.conf: the rule for the end of an address is missing');
  const spelling = [...conf.matchAll(/^\s*location ~\* (\S+)\s*\{ return 301 (\S+); \}/gm)].map(([, rule, to]) => ({ rule: new RegExp(rule, 'i'), to }));
  const exact = /^\s*location ~ (\^\/legal\/\S+) \{/m.exec(conf);
  if (!exact || !spelling.length) throw new Error('site.conf: the rules for the legal pages are missing');
  return { bare: new RegExp(bare[1]), spelling, exact: new RegExp(exact[1]) };
}

/** The headers of every answer, read from the web server's own file. */
export function readHeaders(file = join(ROOT, 'nginx/headers.conf')) {
  const list = Object.fromEntries([...readFileSync(file, 'utf8').matchAll(/^add_header (\S+) "([^"]+)"/gm)].map(([, name, value]) => [name, value]));
  if (!list['Content-Security-Policy']) throw new Error('headers.conf: the security rules are missing');
  return list;
}

export function standIn({ dist = join(ROOT, 'dist'), form } = {}) {
  const old = new Map(readMap().map(({ from, to }) => [from.toLowerCase(), to]));
  const rules = readRules(), headers = readHeaders();
  const isFile = (path) => stat(path).then((s) => s.isFile(), () => false);
  const isFolder = (path) => stat(path).then((s) => s.isDirectory(), () => false);

  return createServer(async (request, answer) => {
    const uri = decodeURIComponent(new URL(request.url, 'http://x').pathname);
    const forward = (to, status = 301) => { answer.writeHead(status, { location: to }); answer.end(); };
    const file = async (path, status = 200) => {
      const all = await readFile(path), type = TYPES[extname(path)] ?? 'application/octet-stream';
      const keep = path.includes('_astro') ? 'public, max-age=31536000, immutable' : path.includes('fonts') ? 'public, max-age=2592000' : 'no-cache';
      const [, from, to] = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range ?? '') ?? [];
      if (from !== undefined && +from < all.length) { // films are asked for in parts
        const end = to ? Math.min(+to, all.length - 1) : all.length - 1;
        answer.writeHead(206, { ...headers, 'cache-control': keep, 'content-type': type, 'accept-ranges': 'bytes', 'content-range': `bytes ${from}-${end}/${all.length}`, 'content-length': end - from + 1 });
        return answer.end(all.subarray(+from, end + 1));
      }
      const zip = all.length > 1024 && /text|xml|svg|javascript/.test(type) && /gzip/.test(request.headers['accept-encoding'] ?? ''), body = zip ? gzipSync(all) : all;
      answer.writeHead(status, { ...headers, 'cache-control': keep, 'content-type': type, 'content-length': body.length, ...(zip ? { 'content-encoding': 'gzip', vary: 'Accept-Encoding' } : { 'accept-ranges': 'bytes' }) });
      answer.end(body);
    };

    const to = old.get((rules.bare.exec(uri)?.groups.front ?? uri).toLowerCase());
    if (to) return forward(to);
    if (uri === '/api/contact') {
      if (!form) return forward('/contact/not-sent/#our-side', 303);
      const on = ask({ host: '127.0.0.1', port: form, path: request.url, method: request.method, headers: request.headers }, (reply) => { answer.writeHead(reply.statusCode, reply.headers); reply.pipe(answer); });
      on.on('error', () => forward('/contact/not-sent/#our-side', 303));
      return request.pipe(on);
    }
    if (!rules.exact.test(uri)) for (const { rule, to: page } of rules.spelling) if (rule.test(uri)) return forward(page);
    const path = join(dist, uri);
    if (!uri.endsWith('/') && await isFile(path)) return file(path);
    if (await isFolder(path)) {
      if (!uri.endsWith('/')) return forward(`${uri}/`);
      if (await isFile(join(path, 'index.html'))) return file(join(path, 'index.html'));
    }
    if (await isFile(join(dist, '404.html'))) return file(join(dist, '404.html'), 404);
    answer.writeHead(404, { 'content-type': 'text/plain' });
    answer.end('404');
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [, , port = '4321', form] = process.argv;
  standIn({ form }).listen(Number(port), '127.0.0.1', () => console.log(`http://127.0.0.1:${port}`));
}
