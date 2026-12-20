import { Drop } from 'liquidjs';
import type { CatalogCollection, CatalogImage, CatalogProduct } from '../catalog/types';

/** Liquid `image` object. Outputs its URL, like Shopify's image drop does. */
export class ImageDrop extends Drop {
  readonly src: string;
  readonly url: string;
  readonly width: number;
  readonly height: number;
  readonly alt: string;
  readonly aspect_ratio: number;
  readonly media_type = 'image';
  readonly presentation = { focal_point: '50.0% 50.0%' };

  constructor(image: CatalogImage) {
    super();
    this.src = image.src;
    this.url = image.src;
    this.width = image.width;
    this.height = image.height;
    this.alt = image.alt;
    this.aspect_ratio = image.height > 0 ? Number((image.width / image.height).toFixed(4)) : 1;
  }

  override valueOf(): string {
    return this.src;
  }
}

export type ImageUrlInfo = {
  image: ImageDrop | null;
  width: number | null;
  height: number | null;
  crop: string | null;
};

/**
 * What `image_url` returns: a URL string that still knows which image it came from,
 * so `image_tag` can build srcset, width and height the way Shopify does.
 */
export class ImageUrlDrop extends Drop {
  constructor(
    readonly url: string,
    readonly info: ImageUrlInfo,
  ) {
    super();
  }

  override valueOf(): string {
    return this.url;
  }
}

export type SchemeSettings = Record<string, string>;

/** Liquid `color_scheme` object. Outputs its id, so `color-{{ scheme }}` works. */
export class ColorSchemeDrop extends Drop {
  constructor(
    readonly id: string,
    readonly settings: SchemeSettings,
  ) {
    super();
  }

  override valueOf(): string {
    return this.id;
  }
}

export type VideoSource = { url: string; mime_type: string; format: string; width: number; height: number };

export class VideoDrop extends Drop {
  readonly media_type = 'video';
  readonly aspect_ratio: number;

  constructor(
    readonly id: string,
    readonly alt: string,
    readonly sources: VideoSource[],
    readonly preview_image: ImageDrop | null,
  ) {
    super();
    const first = sources[0];
    this.aspect_ratio = first && first.height ? Number((first.width / first.height).toFixed(4)) : 16 / 9;
  }

  override valueOf(): string {
    return this.sources[0]?.url ?? '';
  }
}

export type LiquidProduct = ReturnType<typeof toLiquidProduct>;

/** Plain object shaped like Liquid's `product`, with prices in cents. */
export function toLiquidProduct(product: CatalogProduct) {
  const images = product.images.map((image) => new ImageDrop(image));
  const variant = {
    id: product.id * 10,
    title: 'Default Title',
    available: product.available,
    price: product.price,
    compare_at_price: product.compare_at_price,
    url: `${product.url}?variant=${product.id * 10}`,
  };
  return {
    id: product.id,
    handle: product.handle,
    title: product.title,
    vendor: product.vendor,
    type: product.type,
    description: product.description,
    url: product.url,
    available: product.available,
    price: product.price,
    price_min: product.price,
    price_max: product.price_max,
    price_varies: product.price_max > product.price,
    compare_at_price: product.compare_at_price,
    compare_at_price_min: product.compare_at_price,
    featured_image: images[0] ?? null,
    featured_media: images[0] ?? null,
    images,
    media: images,
    first_available_variant: variant,
    selected_or_first_available_variant: variant,
    variants: [variant],
  };
}

export function toLiquidCollection(collection: CatalogCollection, products: CatalogProduct[]) {
  const members = products.filter((product) => product.type === collection.title).map(toLiquidProduct);
  return {
    handle: collection.handle,
    title: collection.title,
    description: collection.description,
    url: collection.url,
    image: collection.image ? new ImageDrop(collection.image) : null,
    featured_image: collection.image ? new ImageDrop(collection.image) : null,
    products: members,
    products_count: members.length,
    all_products_count: members.length,
  };
}
