import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import tailwind from '@astrojs/tailwind';
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';

// Puts each case-study table in its own box, so a wide one scrolls sideways on a phone.
const tableBox = () => (tree) => {
  const walk = (node) => node.children?.forEach((child, i) => {
    if (child.type === 'element' && child.tagName === 'table') {
      node.children[i] = { type: 'element', tagName: 'div', properties: { className: ['table-box'] }, children: [child] };
    } else walk(child);
  });
  walk(tree);
};

// https://astro.build/config
export default defineConfig({
  site: 'https://www.rushabhkalme.me',
  output: 'static',
  markdown: { rehypePlugins: [tableBox] },
  integrations: [
    mdx(),
    tailwind({ applyBaseStyles: false }),
    sitemap(),
  ],
  adapter: vercel(),
  build: {
    inlineStylesheets: 'auto',
  },
});
