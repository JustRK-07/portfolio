export const shotSizes = ['peek', 640, 1000] as const;

/** Address of a smaller copy of a project screenshot, made at build time by src/pages/shots. */
export const shot = (src: string, size: (typeof shotSizes)[number]) => `/shots/${size}/${src.split('/').pop()}`;

/** `srcset` listing the smaller copies and the original. */
export const shotSet = (src: string, width: number) =>
  [...shotSizes.filter((s): s is 640 | 1000 => typeof s === 'number' && s < width).map((s) => `${shot(src, s)} ${s}w`), `${src} ${width}w`].join(', ');
