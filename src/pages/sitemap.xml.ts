import type { APIRoute } from 'astro';

/** Every page there is, worked out from the files, so that none is forgotten and none is listed that does not exist. */
const files = Object.keys(import.meta.glob('./**/*.astro'));
const legal = Object.keys(import.meta.glob('../legal/*.html')).map((file) => `/legal/${file.split('/').pop()!.replace('.html', '')}/`);
const pages = files
  .filter((file) => !/404|\[|\/contact\/(not-)?sent/.test(file))
  .map((file) => file.replace(/^\./, '').replace(/(\/index)?\.astro$/, '/'));

export const GET: APIRoute = ({ site }) => {
  const list = [...new Set(pages)].sort().concat(legal.sort()).map((page) => `  <url><loc>${new URL(page, site).href}</loc></url>`);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${list.join('\n')}\n</urlset>\n`, {
    headers: { 'content-type': 'application/xml' },
  });
};
