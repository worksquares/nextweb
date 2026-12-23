import { readFile } from 'node:fs/promises';

/** Browsers still ask for this address by themselves. An icon file may hold PNGs as they are: a small table, then the two. */
export const GET = async () => {
  const pictures = await Promise.all([16, 32].map((size) => readFile(`src/logo/favicon-${size}.png`)));
  const head = Buffer.alloc(6 + 16 * pictures.length);
  head.writeUInt16LE(1, 2); head.writeUInt16LE(pictures.length, 4);
  let at = head.length;
  pictures.forEach((png, i) => {
    const o = 6 + 16 * i;
    head[o] = head[o + 1] = [16, 32][i];
    head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(png.length, o + 8); head.writeUInt32LE(at, o + 12);
    at += png.length;
  });
  return new Response(Buffer.concat([head, ...pictures]), { headers: { 'content-type': 'image/x-icon' } });
};
