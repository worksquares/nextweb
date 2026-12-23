import icon from '../logo/favicon.svg?raw';
export const GET = () => new Response(icon, { headers: { 'content-type': 'image/svg+xml' } });
