export type CatalogImage = {
  src: string;
  width: number;
  height: number;
  alt: string;
};

export type CatalogProduct = {
  id: number;
  handle: string;
  title: string;
  vendor: string;
  type: string;
  description: string;
  url: string;
  available: boolean;
  /** Integer cents, like Liquid's product.price. */
  price: number;
  price_max: number;
  compare_at_price: number | null;
  images: CatalogImage[];
};

export type CatalogCollection = {
  handle: string;
  title: string;
  description: string;
  url: string;
  image: CatalogImage | null;
  products_count: number;
};

export type Catalog = {
  shop: {
    name: string;
    currency: string;
    money_format: string;
    money_with_currency_format: string;
  };
  products: CatalogProduct[];
  collections: CatalogCollection[];
  fetchedAt: string;
  source?: 'live' | 'fallback';
};
