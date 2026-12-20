import { cacheLife } from 'next/cache';
import fallback from '@/data/catalog.json';
import { CATALOG_QUERY, isUsableCatalog, normalizeCatalog, type RawCatalogResponse } from './normalize';
import type { Catalog } from './types';

const ENDPOINT = 'https://furniture.mock.shop/api';

/**
 * Sample products for the playground, fetched once at build time from Shopify's public
 * mock.shop Storefront API. Any failure (offline build, timeout, bad response) falls
 * back to the committed snapshot, so builds never depend on the network.
 * Set SECTIONSMITH_OFFLINE=1 to skip the request entirely.
 */
export async function getCatalog(): Promise<Catalog> {
  'use cache';
  cacheLife('max');

  if (process.env.SECTIONSMITH_OFFLINE !== '1') {
    try {
      const response = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Shopify-Storefront-Access-Token': 'public' },
        body: JSON.stringify({ query: CATALOG_QUERY }),
        signal: AbortSignal.timeout(8000),
      });
      if (response.ok) {
        const json = (await response.json()) as RawCatalogResponse;
        const catalog = normalizeCatalog(json, new Date().toISOString());
        if (!json.errors && isUsableCatalog(catalog)) return { ...catalog, source: 'live' };
      }
    } catch {
      // Fall through to the snapshot.
    }
  }
  return { ...(fallback as Catalog), source: 'fallback' };
}

/** Build timestamp, cached with the pages, used to keep the countdown demo in the future. */
export async function getBuildTime(): Promise<string> {
  'use cache';
  cacheLife('max');
  return new Date().toISOString();
}
