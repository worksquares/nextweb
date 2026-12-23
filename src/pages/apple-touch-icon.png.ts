import sharp from 'sharp';
export const GET = async () => new Response(await sharp('src/logo/app-icon.png').resize(180, 180).png({ palette: true }).toBuffer(), { headers: { 'content-type': 'image/png' } });
