import type { Catalog, CatalogImage } from './catalog/types';

/**
 * The playground's "Files" library. JSON templates reference store files as
 * shopify://shop_images/<name>; here every catalog image gets the name
 * "<product-handle>-<n>.png" (n starts at 1), and one demo video is bundled.
 */
export const SHOP_IMAGES = 'shopify://shop_images/';
export const SHOP_VIDEOS = 'shopify://files/videos/';

export type SampleImage = CatalogImage & { ref: string; label: string };

export type SampleVideo = {
  ref: string;
  src: string;
  width: number;
  height: number;
  alt: string;
  label: string;
  posterRef: string;
};

export const SAMPLE_VIDEOS: SampleVideo[] = [
  {
    ref: `${SHOP_VIDEOS}living-room-loop.mp4`,
    src: '/samples/living-room-loop.mp4',
    width: 720,
    height: 900,
    alt: 'Slow pan across a sunlit living room with a taupe sofa',
    label: 'Living room, slow pan (6 s loop)',
    posterRef: `${SHOP_IMAGES}modular-taupe-oak-sofa-3.png`,
  },
];

export function imageRef(handle: string, position: number): string {
  return `${SHOP_IMAGES}${handle}-${position}.png`;
}

export function sampleImages(catalog: Catalog): SampleImage[] {
  return catalog.products.flatMap((product) =>
    product.images.map((image, index) => ({
      ...image,
      ref: imageRef(product.handle, index + 1),
      label: image.alt,
    })),
  );
}

export function resolveImageRef(ref: unknown, catalog: Catalog): CatalogImage | null {
  if (typeof ref !== 'string' || !ref.startsWith(SHOP_IMAGES)) return null;
  const match = /^(.+)-(\d+)\.\w+$/.exec(ref.slice(SHOP_IMAGES.length));
  if (!match) return null;
  const product = catalog.products.find((entry) => entry.handle === match[1]);
  return product?.images[Number(match[2]) - 1] ?? null;
}

export function resolveVideoRef(ref: unknown): SampleVideo | null {
  if (typeof ref !== 'string') return null;
  return SAMPLE_VIDEOS.find((video) => video.ref === ref) ?? null;
}

/** shopify:// links in settings become storefront paths, as Shopify does. */
export function resolveUrl(value: unknown): string | null {
  if (typeof value !== 'string' || value.trim() === '') return null;
  const match = /^shopify:\/\/(products|collections|pages|blogs|policies)\/(.+)$/.exec(value);
  if (match) return `/${match[1]}/${match[2]}`;
  if (value === 'shopify://collections') return '/collections';
  return value;
}
