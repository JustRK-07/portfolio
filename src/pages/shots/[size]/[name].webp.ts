import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import sharp from 'sharp';
import { shotSizes } from '../../../data/shot';

// Smaller copies of the project screenshots, so a phone or a hover preview
// does not download the full-size file.
export async function getStaticPaths() {
  const files = new Set((await getCollection('projects')).flatMap((p) => [p.data.thumbnail, ...(p.data.images ?? [])]));
  return [...files].flatMap((src) => shotSizes.map((size) => ({
    params: { size: String(size), name: src.split('/').pop()!.replace(/\.webp$/, '') },
    props: { src, size },
  })));
}

export const GET: APIRoute = async ({ props }) => {
  const image = sharp(`public${props.src}`);
  if (props.size === 'peek') image.resize(600, 376, { fit: 'cover', position: 'left top' });
  else image.resize({ width: props.size, withoutEnlargement: true });
  const file = await image.webp({ quality: props.size === 'peek' ? 72 : 82 }).toBuffer();
  return new Response(new Uint8Array(file), { headers: { 'Content-Type': 'image/webp' } });
};
