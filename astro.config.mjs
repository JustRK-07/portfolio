import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import tailwind from '@astrojs/tailwind';
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';

// The `updated` date of each project, for the sitemap.
const updated = Object.fromEntries(readdirSync('src/content/projects').map((f) => [
  `/projects/${f.replace(/\.mdx?$/, '')}/`,
  readFileSync(`src/content/projects/${f}`, 'utf8').match(/^updated: "(.+)"$/m)?.[1],
]));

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
  // Fetches a page of this site as soon as someone points at its link.
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  markdown: { rehypePlugins: [tableBox] },
  integrations: [
    mdx(),
    tailwind({ applyBaseStyles: false }),
    sitemap({
      serialize: (item) => {
        const date = updated[new URL(item.url).pathname];
        return date ? { ...item, lastmod: date } : item;
      },
    }),
  ],
  adapter: vercel(),
  build: {
    inlineStylesheets: 'auto',
  },
});
