import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import sharp from 'sharp';

// A 1200×630 preview image per project, for links shared on LinkedIn, WhatsApp and so on.
export async function getStaticPaths() {
  return (await getCollection('projects', (p) => p.data.caseStudy))
    .map((p) => ({ params: { slug: p.slug }, props: { images: p.data.images ?? [p.data.thumbnail] } }));
}

export const GET: APIRoute = async ({ props }) => {
  const files = (props.images as string[]).map((src) => `public${src}`);
  const { width = 0, height = 0 } = await sharp(files[0]).metadata();
  let image;
  if (height > width) {
    // Phone screenshots stand side by side instead of being cropped to a strip.
    const phones = await Promise.all(files.slice(0, 3).map((f) => sharp(f).resize({ height: 550 }).toBuffer({ resolveWithObject: true })));
    const gap = 44;
    let left = Math.round((1200 - phones.reduce((w, p) => w + p.info.width, gap * (phones.length - 1))) / 2);
    const layers = phones.map((p) => {
      const layer = { input: p.data, top: 40, left };
      left += p.info.width + gap;
      return layer;
    });
    image = sharp({ create: { width: 1200, height: 630, channels: 3, background: '#F5EFE6' } }).composite(layers);
  } else {
    image = sharp(files[0]).resize(1200, 630, { fit: 'cover', position: 'top' });
  }
  return new Response(new Uint8Array(await image.jpeg({ quality: 82 }).toBuffer()), { headers: { 'Content-Type': 'image/jpeg' } });
};
