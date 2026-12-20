/**
 * Refreshes src/data/catalog.json, the committed fallback the build uses when
 * furniture.mock.shop can't be reached. Run: npm run catalog:refresh
 */
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { CATALOG_QUERY, isUsableCatalog, normalizeCatalog } from '../src/lib/catalog/normalize.ts';

const ENDPOINT = 'https://furniture.mock.shop/api';
const target = fileURLToPath(new URL('../src/data/catalog.json', import.meta.url));

const response = await fetch(ENDPOINT, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'X-Shopify-Storefront-Access-Token': 'public' },
  body: JSON.stringify({ query: CATALOG_QUERY }),
  signal: AbortSignal.timeout(15000),
});

if (!response.ok) {
  console.error(`mock.shop answered ${response.status}; fallback catalog left unchanged.`);
  process.exit(1);
}

const json = await response.json();
if (json.errors) {
  console.error('mock.shop returned GraphQL errors:', JSON.stringify(json.errors));
  process.exit(1);
}

const catalog = normalizeCatalog(json, new Date().toISOString());
if (!isUsableCatalog(catalog)) {
  console.error(`Only ${catalog.products.length} usable products; fallback catalog left unchanged.`);
  process.exit(1);
}

await writeFile(target, `${JSON.stringify(catalog, null, 2)}\n`);
console.log(`Wrote ${catalog.products.length} products and ${catalog.collections.length} collections to src/data/catalog.json`);
