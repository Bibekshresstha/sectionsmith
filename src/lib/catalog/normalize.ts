/**
 * Turns a furniture.mock.shop Storefront API response into the small, Liquid-shaped
 * catalog the playground renders with. Prices become integer cents (like Liquid's
 * `product.price`), and alt text is rebuilt from titles because the mock catalog's
 * `altText` values are image-generation prompts, not descriptions.
 *
 * Dependency-free on purpose: scripts/refresh-catalog.mjs imports it with Node's
 * built-in TypeScript type stripping.
 */
import type { Catalog, CatalogCollection, CatalogImage, CatalogProduct } from './types';

export const CATALOG_QUERY = /* GraphQL */ `
  query SectionsmithCatalog {
    shop { name }
    products(first: 50, sortKey: TITLE) {
      nodes {
        id
        handle
        title
        vendor
        productType
        description
        availableForSale
        priceRange { minVariantPrice { amount currencyCode } maxVariantPrice { amount } }
        compareAtPriceRange { minVariantPrice { amount } }
        images(first: 3) { nodes { url width height } }
      }
    }
    collections(first: 10) {
      nodes { handle title description image { url width height } }
    }
  }
`;

type Money = { amount: string; currencyCode?: string };
type RawImage = { url: string; width?: number | null; height?: number | null };
type RawProduct = {
  id: string;
  handle: string;
  title: string;
  vendor: string;
  productType: string;
  description: string;
  availableForSale: boolean;
  priceRange: { minVariantPrice: Money; maxVariantPrice: Money };
  compareAtPriceRange?: { minVariantPrice?: Money | null } | null;
  images: { nodes: RawImage[] };
};
type RawCollection = {
  handle: string;
  title: string;
  description: string;
  image?: RawImage | null;
};
export type RawCatalogResponse = {
  data?: {
    shop?: { name?: string };
    products?: { nodes?: RawProduct[] };
    collections?: { nodes?: RawCollection[] };
  };
  errors?: unknown;
};

const ALT_SUFFIXES = ['', ', another angle', ' in a room setting'];

export function toCents(amount: string | number | null | undefined): number {
  const value = typeof amount === 'number' ? amount : Number.parseFloat(amount ?? '');
  return Number.isFinite(value) ? Math.round(value * 100) : 0;
}

export function numericId(gid: string): number {
  const match = /(\d+)$/.exec(gid);
  return match ? Number(match[1]) : 0;
}

function image(raw: RawImage, alt: string, fallbackWidth: number, fallbackHeight: number): CatalogImage {
  return {
    src: raw.url,
    width: raw.width ?? fallbackWidth,
    height: raw.height ?? fallbackHeight,
    alt,
  };
}

export function normalizeProduct(raw: RawProduct): CatalogProduct {
  const images = raw.images.nodes.map((node, index) =>
    image(node, `${raw.title}${ALT_SUFFIXES[index] ?? `, view ${index + 1}`}`, 768, 1344),
  );
  const price = toCents(raw.priceRange.minVariantPrice.amount);
  const compareAt = toCents(raw.compareAtPriceRange?.minVariantPrice?.amount);
  return {
    id: numericId(raw.id),
    handle: raw.handle,
    title: raw.title,
    vendor: raw.vendor,
    type: raw.productType,
    description: raw.description,
    url: `/products/${raw.handle}`,
    available: raw.availableForSale,
    price,
    price_max: toCents(raw.priceRange.maxVariantPrice.amount),
    compare_at_price: compareAt > price ? compareAt : null,
    images,
  };
}

export function normalizeCatalog(response: RawCatalogResponse, fetchedAt: string): Catalog {
  const products = (response.data?.products?.nodes ?? []).map(normalizeProduct);
  const currency =
    response.data?.products?.nodes?.[0]?.priceRange.minVariantPrice.currencyCode ?? 'USD';
  const collections: CatalogCollection[] = (response.data?.collections?.nodes ?? []).map((node) => ({
    handle: node.handle,
    title: node.title,
    description: node.description,
    url: `/collections/${node.handle}`,
    image: node.image ? image(node.image, node.title, 768, 1344) : null,
    products_count: products.filter((product) => product.type === node.title).length,
  }));
  return {
    shop: {
      name: response.data?.shop?.name ?? 'Demo store',
      currency,
      money_format: '${{amount}}',
      money_with_currency_format: `\${{amount}} ${currency}`,
    },
    products,
    collections,
    fetchedAt,
  };
}

/** A catalog is usable when it has enough products with images to fill the demos. */
export function isUsableCatalog(catalog: Catalog): boolean {
  return catalog.products.length >= 10 && catalog.products.every((product) => product.images.length > 0);
}
