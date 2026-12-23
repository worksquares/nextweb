/** The address the old site had for its logo: the mark alone, 80 x 80. Mails and other sites may still show it. */
import mark from '../../../logo/mark.svg?raw';
const svg = mark.replace(/<svg([^>]*?)>/, (_, a) => `<svg${a.replace(/\s(width|height)="[^"]*"/g, '')} width="80" height="80">`);
export const GET = () => new Response(svg, { headers: { 'content-type': 'image/svg+xml' } });
