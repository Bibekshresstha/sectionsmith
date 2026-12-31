/**
 * Seeds a real Shopify development store with the playground's furniture catalog
 * (src/data/catalog.json, from furniture.mock.shop), so the eight sections render there with
 * the demo content from theme/templates/index.json: real products behind the hotspots and
 * testimonial links, and the Files the template names as shopify://shop_images/<name>.png.
 *
 * Re-runnable: everything is matched by handle (or filename) and updated, never duplicated.
 * Nothing is deleted. productSet sets each product's variant and collection membership to the
 * catalog's.
 *
 *   npm run seed:store -- --store <shop>.myshopify.com [--only files,products] [--api-version 2026-10]
 *
 * Steps, in order: files, collections, products, publish, pages, menus.
 * It calls `shopify store execute`, so run `shopify store auth --store <shop> --scopes
 * write_products,write_files,write_publications,write_inventory,write_online_store_navigation,write_content`
 * first. The Shopify CLI keeps the token; this script never sees it.
 */
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import sharp from 'sharp';

const run = promisify(execFile);
const root = fileURLToPath(new URL('..', import.meta.url));
const readJson = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'));

const STEPS = ['files', 'collections', 'products', 'publish', 'pages', 'menus'];

function parseArgs(argv) {
  const value = (name) => {
    const index = argv.findIndex((arg) => arg === `--${name}` || arg.startsWith(`--${name}=`));
    if (index === -1) return undefined;
    const arg = argv[index];
    return arg.includes('=') ? arg.slice(arg.indexOf('=') + 1) : argv[index + 1];
  };
  const store = value('store');
  if (!store || !/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(store)) {
    console.error('Usage: npm run seed:store -- --store <shop>.myshopify.com [--only step,step] [--api-version 2026-10]');
    console.error(`Steps: ${STEPS.join(', ')}`);
    process.exit(2);
  }
  const only = value('only')?.split(',').map((step) => step.trim()) ?? [...STEPS];
  const unknown = only.filter((step) => !STEPS.includes(step));
  if (unknown.length) {
    console.error(`Unknown step(s): ${unknown.join(', ')}. Steps: ${STEPS.join(', ')}`);
    process.exit(2);
  }
  return { store, version: value('api-version') ?? '2026-10', only: new Set(only) };
}

const args = parseArgs(process.argv.slice(2));
const work = mkdtempSync(join(tmpdir(), 'sectionsmith-seed-'));
let calls = 0;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const log = (message) => console.log(message);
const chunk = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, i * size + size));
const basename = (url) => new URL(url).pathname.split('/').pop() ?? '';

/** One Admin GraphQL operation through the Shopify CLI. Retries when Shopify throttles. */
async function gql(query, variables = {}) {
  const id = ++calls;
  const queryFile = join(work, `${id}.graphql`);
  const variableFile = join(work, `${id}.vars.json`);
  const outputFile = join(work, `${id}.out.json`);
  writeFileSync(queryFile, query);
  writeFileSync(variableFile, JSON.stringify(variables));
  const cli = ['store', 'execute', '--store', args.store, '--version', args.version, '--json', '--no-color'];
  cli.push('--query-file', queryFile, '--variable-file', variableFile, '--output-file', outputFile);
  if (/^\s*mutation\b/.test(query)) cli.push('--allow-mutations');
  for (let attempt = 1; ; attempt++) {
    try {
      await run('shopify', cli, { maxBuffer: 64 * 1024 * 1024, env: { ...process.env, NO_COLOR: '1' } });
      return JSON.parse(readFileSync(outputFile, 'utf8'));
    } catch (error) {
      const message = String(error?.stderr ?? error)
        .replace(new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*[A-Za-z]`, 'g'), '')
        .split('\n')
        .map((line) => line.replace(/^[\s│╭╰─]+|[\s│╮╯─]+$/g, ''))
        .filter((line) => line && !/^(Loading stored store auth|Executing GraphQL operation)/.test(line))
        .join('\n');
      if (attempt < 6 && /throttl|429|timed? ?out|ECONNRESET|503|502/i.test(message)) {
        await sleep(2000 * attempt);
        continue;
      }
      throw new Error(`GraphQL operation ${id} failed:\n${message}`, { cause: error });
    }
  }
}

function check(label, payload) {
  const errors = payload?.userErrors ?? [];
  if (errors.length) throw new Error(`${label}: ${errors.map((e) => `${(e.field ?? []).join('.')} ${e.message}`.trim()).join('; ')}`);
}

// ---------------------------------------------------------------------------------------------
// Source data: the playground's catalog and the demo template
// ---------------------------------------------------------------------------------------------
const catalog = readJson('src/data/catalog.json');
/** Collections hold the products whose type is the collection title, as in src/lib/catalog/normalize.ts. */
const collectionsOf = (product) => catalog.collections.filter((c) => c.title === product.type).map((c) => c.handle);
const descriptionHtml = (text) => `<p>${text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>`;

/** Demo pages the template links to (shopify://pages/<handle>) that a new store doesn't have. */
const PAGES = [
  {
    handle: 'showrooms',
    title: 'Showrooms',
    body: '<p>This is a demo store for the Sectionsmith section pack, so there are no real showrooms to visit.</p>',
  },
];

/** The main menu: home, the catalog's collections, then everything. */
const MAIN_MENU = {
  handle: 'main-menu',
  title: 'Main menu',
  links: [
    { title: 'Home', url: '/' },
    ...catalog.collections.map((c) => ({ title: c.title, url: `/collections/${c.handle}` })),
    { title: 'Shop all', url: '/collections/all' },
  ],
};

/** shopify://shop_images/<name> references in the theme's JSON templates. */
function shopImages() {
  const names = new Set();
  const dir = join(root, 'theme/templates');
  for (const file of readdirSync(dir).filter((entry) => entry.endsWith('.json'))) {
    for (const match of readFileSync(join(dir, file), 'utf8').matchAll(/shopify:\/\/shop_images\/([^"\s]+)/g)) names.add(match[1]);
  }
  return [...names].sort();
}

/** "<handle>-<n>.png" is the product's nth image (n from 1), as in src/lib/samples.ts. */
function imageFor(name) {
  const match = /^(.+)-(\d+)\.\w+$/.exec(name);
  const product = match && catalog.products.find((p) => p.handle === match[1]);
  const image = product?.images[Number(match?.[2]) - 1];
  if (!image) throw new Error(`shop_images/${name}: the catalog has no product image with that name`);
  return image;
}

// ---------------------------------------------------------------------------------------------
// Store state
// ---------------------------------------------------------------------------------------------
const PRODUCT_FIELDS = `id handle
  media(first: 20) { nodes { id status } }
  variants(first: 10) { nodes { id } }`;

async function storeProducts() {
  const found = new Map();
  let after = null;
  do {
    const data = await gql(
      `query($after: String) { products(first: 100, after: $after) { nodes { ${PRODUCT_FIELDS} } pageInfo { hasNextPage endCursor } } }`,
      { after },
    );
    for (const node of data.products.nodes) found.set(node.handle, node);
    after = data.products.pageInfo.hasNextPage ? data.products.pageInfo.endCursor : null;
  } while (after);
  return found;
}

async function storeCollections() {
  const data = await gql(`{ collections(first: 250) { nodes { id handle title image { url } } } }`);
  return new Map(data.collections.nodes.map((node) => [node.handle, node]));
}

async function onlineStorePublication() {
  // Publication.name is deprecated but still the plain channel name; the catalog title ends "for Online Store".
  const data = await gql(`{ publications(first: 25) { nodes { id name catalog { title } } } }`);
  const publication = data.publications.nodes.find((node) => node.name === 'Online Store' || /\bfor Online Store$/.test(node.catalog?.title ?? ''));
  if (!publication) throw new Error('No "Online Store" publication on this store.');
  return publication.id;
}

// ---------------------------------------------------------------------------------------------
// Steps
// ---------------------------------------------------------------------------------------------
async function seedFiles() {
  for (const name of shopImages()) {
    if (await findFile(name)) {
      log(`files: ${name} already there`);
      continue;
    }
    const image = imageFor(name);
    const id = await uploadFile(name, image.src, image.alt);
    for (let attempt = 0; ; attempt++) {
      const data = await gql(
        `query($id: ID!) { node(id: $id) { ... on MediaImage { fileStatus image { url } fileErrors { message } } } }`,
        { id },
      );
      const file = data.node;
      if (file?.fileStatus === 'FAILED') throw new Error(`file ${name} failed: ${file.fileErrors.map((e) => e.message).join('; ')}`);
      if (file?.fileStatus === 'READY' && file.image) {
        const stored = basename(file.image.url);
        if (stored !== name) throw new Error(`file ${name} was stored as ${stored}; shopify://shop_images/${name} won't find it`);
        break;
      }
      if (attempt > 20) throw new Error(`file ${name} still ${file?.fileStatus ?? 'missing'} after waiting`);
      await sleep(3000);
    }
    log(`files: ${name} created`);
  }
}

async function findFile(name) {
  const stem = name.replace(/\.[a-z0-9]+$/i, '');
  const data = await gql(`query($q: String!) { files(first: 50, query: $q) { nodes { id ... on MediaImage { image { url } } } } }`, {
    q: `filename:${stem}*`,
  });
  // Exact stored filename only, so x.jpg or x_<uuid>.png never count as x.png.
  return data.files.nodes.find((node) => node.image?.url && basename(node.image.url) === name) ?? null;
}

/**
 * Shopify names a file after its real format (a JPEG sent as "x.png" is stored as x.jpg), so the
 * photo is re-encoded in the format the filename asks for and sent through a staged upload.
 */
async function uploadFile(name, source, alt) {
  const response = await fetch(source);
  if (!response.ok) throw new Error(`file ${name}: download of ${source} failed (${response.status})`);
  const format = name.toLowerCase().endsWith('.png') ? 'png' : name.toLowerCase().endsWith('.webp') ? 'webp' : 'jpeg';
  const bytes = await sharp(Buffer.from(await response.arrayBuffer())).toFormat(format).toBuffer();
  const mimeType = `image/${format}`;
  const staged = await gql(
    `mutation($input: [StagedUploadInput!]!) { stagedUploadsCreate(input: $input) { stagedTargets { url resourceUrl parameters { name value } } userErrors { field message } } }`,
    { input: [{ filename: name, mimeType, resource: 'IMAGE', httpMethod: 'POST', fileSize: String(bytes.length) }] },
  );
  check(`staged upload ${name}`, staged.stagedUploadsCreate);
  const target = staged.stagedUploadsCreate.stagedTargets[0];
  const form = new FormData();
  for (const parameter of target.parameters) form.append(parameter.name, parameter.value);
  form.append('file', new Blob([new Uint8Array(bytes)], { type: mimeType }), name);
  const upload = await fetch(target.url, { method: 'POST', body: form });
  if (!upload.ok) throw new Error(`file ${name}: staged upload failed (${upload.status})`);
  const created = await gql(
    `mutation($files: [FileCreateInput!]!) { fileCreate(files: $files) { files { id } userErrors { field message code } } }`,
    { files: [{ originalSource: target.resourceUrl, filename: name, alt, contentType: 'IMAGE', duplicateResolutionMode: 'RAISE_ERROR' }] },
  );
  check(`file ${name}`, created.fileCreate);
  return created.fileCreate.files[0].id;
}

async function seedCollections() {
  const existing = await storeCollections();
  let created = 0;
  let updated = 0;
  for (const collection of catalog.collections) {
    const found = existing.get(collection.handle);
    // Alphabetical, like the catalog (mock.shop sorted by title), so no manual order to keep.
    const base = { title: collection.title, handle: collection.handle, descriptionHtml: descriptionHtml(collection.description), sortOrder: 'ALPHA_ASC' };
    const image = collection.image ? { src: collection.image.src, altText: collection.image.alt } : undefined;
    if (!found) {
      const result = await gql(
        `mutation($c: CollectionInput!) { collectionCreate(input: $c) { collection { id } userErrors { field message } } }`,
        { c: { ...base, ...(image ? { image } : {}) } },
      );
      check(`collection ${collection.handle}`, result.collectionCreate);
      created++;
    } else {
      const result = await gql(
        `mutation($c: CollectionInput!) { collectionUpdate(input: $c) { collection { id } userErrors { field message } } }`,
        { c: { id: found.id, ...base, ...(image && !found.image ? { image } : {}) } },
      );
      check(`collection ${collection.handle}`, result.collectionUpdate);
      updated++;
    }
  }
  log(`collections: ${created} created, ${updated} updated`);
}

function productInput(product, found, collectionIds) {
  // Keep media that is already there (matched in order); only new images are downloaded.
  const files = product.images.map((image, index) => {
    const media = found?.media.nodes[index];
    return media ? { id: media.id, alt: image.alt } : { originalSource: image.src, alt: image.alt, contentType: 'IMAGE' };
  });
  const variantId = found?.variants.nodes[0]?.id;
  return {
    handle: product.handle,
    title: product.title,
    descriptionHtml: descriptionHtml(product.description),
    vendor: product.vendor,
    productType: product.type,
    status: 'ACTIVE',
    collections: collectionIds,
    // One default variant: the catalog has a single price per product (price == price_max).
    productOptions: [{ name: 'Title', position: 1, values: [{ name: 'Default Title' }] }],
    variants: [
      {
        ...(variantId ? { id: variantId } : {}),
        optionValues: [{ optionName: 'Title', name: 'Default Title' }],
        price: (product.price / 100).toFixed(2),
        compareAtPrice: product.compare_at_price ? (product.compare_at_price / 100).toFixed(2) : null,
        position: 1,
        taxable: true,
        // Untracked inventory: always in stock, so the cart always works.
        inventoryPolicy: 'DENY',
        inventoryItem: { tracked: false, requiresShipping: true },
      },
    ],
    files,
  };
}

async function seedProducts() {
  const existing = await storeProducts();
  const onStore = await storeCollections();
  let created = 0;
  let updated = 0;
  for (const product of catalog.products) {
    if (product.price !== product.price_max) throw new Error(`product ${product.handle} has a price range; the seed makes one variant`);
    const found = existing.get(product.handle);
    const collectionIds = collectionsOf(product).map((handle) => {
      const collection = onStore.get(handle);
      if (!collection) throw new Error(`product ${product.handle}: collection ${handle} is missing; run the collections step first`);
      return collection.id;
    });
    const result = await gql(
      `mutation($input: ProductSetInput!, $identifier: ProductSetIdentifiers) {
        productSet(input: $input, identifier: $identifier, synchronous: true) {
          product { ${PRODUCT_FIELDS} }
          userErrors { field message code }
        }
      }`,
      { input: productInput(product, found, collectionIds), identifier: { handle: product.handle } },
    );
    check(`product ${product.handle}`, result.productSet);
    if (found) updated++;
    else created++;
    process.stdout.write('.');
  }
  process.stdout.write('\n');
  log(`products: ${created} created, ${updated} updated`);
  await waitForMedia();
}

async function waitForMedia() {
  for (let attempt = 0; ; attempt++) {
    const products = await storeProducts();
    const pending = catalog.products.flatMap((product) =>
      (products.get(product.handle)?.media.nodes ?? []).filter((media) => media.status !== 'READY').map((media) => `${product.handle} ${media.status}`),
    );
    const failed = pending.filter((entry) => entry.endsWith('FAILED'));
    if (failed.length) throw new Error(`product media failed: ${failed.join(', ')}`);
    if (!pending.length) {
      log('products: all media ready');
      return;
    }
    if (attempt > 30) throw new Error(`product media still processing: ${pending.join(', ')}`);
    await sleep(4000);
  }
}

async function seedPublish() {
  const publicationId = await onlineStorePublication();
  const products = await storeProducts();
  const onStore = await storeCollections();
  const targets = [
    ...catalog.products.map((product) => products.get(product.handle)?.id),
    ...catalog.collections.map((collection) => onStore.get(collection.handle)?.id),
  ].filter(Boolean);
  const status = await gql(
    `query($ids: [ID!]!, $pub: ID!) { nodes(ids: $ids) { id ... on Product { publishedOnPublication(publicationId: $pub) } ... on Collection { publishedOnPublication(publicationId: $pub) } } }`,
    { ids: targets, pub: publicationId },
  );
  const unpublished = status.nodes.filter((node) => node && !node.publishedOnPublication).map((node) => node.id);
  for (const batch of chunk(unpublished, 10)) {
    const fields = batch.map((_, i) => `p${i}: publishablePublish(id: $id${i}, input: [{ publicationId: $pub }]) { userErrors { field message } }`).join('\n');
    const decl = [...batch.map((_, i) => `$id${i}: ID!`), '$pub: ID!'].join(', ');
    const vars = { pub: publicationId, ...Object.fromEntries(batch.map((id, i) => [`id${i}`, id])) };
    const result = await gql(`mutation(${decl}) {\n${fields}\n}`, vars);
    batch.forEach((id, i) => check(`publish ${id}`, result[`p${i}`]));
  }
  log(`publish: ${targets.length} products and collections on the Online Store, ${unpublished.length} newly published`);

  // A new store comes with an empty "Home page" collection (handle frontpage) on the Online Store,
  // which /collections would list next to the catalog's four. Take it off the channel; never delete it.
  const frontpage = onStore.get('frontpage');
  if (frontpage) {
    const state = await gql(
      `query($id: ID!, $pub: ID!) { collection(id: $id) { productsCount { count } publishedOnPublication(publicationId: $pub) } }`,
      { id: frontpage.id, pub: publicationId },
    );
    if (state.collection.publishedOnPublication && state.collection.productsCount.count === 0) {
      const result = await gql(
        `mutation($id: ID!, $pub: ID!) { publishableUnpublish(id: $id, input: [{ publicationId: $pub }]) { userErrors { field message } } }`,
        { id: frontpage.id, pub: publicationId },
      );
      check('unpublish frontpage', result.publishableUnpublish);
      log('publish: the empty default "Home page" collection is off the Online Store');
    }
  }
}

async function seedPages() {
  const data = await gql(`{ pages(first: 250) { nodes { id handle } } }`);
  const existing = new Map(data.pages.nodes.map((node) => [node.handle, node.id]));
  if (!existing.has('contact')) console.warn('  ! the store has no "contact" page; the FAQ section links to /pages/contact');
  for (const page of PAGES) {
    const input = { title: page.title, handle: page.handle, body: page.body, isPublished: true };
    const id = existing.get(page.handle);
    const result = id
      ? await gql(`mutation($id: ID!, $page: PageUpdateInput!) { pageUpdate(id: $id, page: $page) { page { id } userErrors { field message code } } }`, { id, page: input })
      : await gql(`mutation($page: PageCreateInput!) { pageCreate(page: $page) { page { id } userErrors { field message code } } }`, { page: input });
    check(`page ${page.handle}`, id ? result.pageUpdate : result.pageCreate);
    log(`pages: ${page.handle} ${id ? 'updated' : 'created'}`);
  }
}

async function seedMenus() {
  const collections = await storeCollections();
  const toItem = (link) => {
    if (link.url === '/') return { title: link.title, type: 'FRONTPAGE', items: [] };
    if (link.url === '/collections/all') return { title: link.title, type: 'CATALOG', items: [] };
    const handle = link.url.replace('/collections/', '');
    const resourceId = collections.get(handle)?.id;
    if (!resourceId) throw new Error(`menu link "${link.title}" points at ${link.url}, which the store doesn't have`);
    return { title: link.title, type: 'COLLECTION', resourceId, items: [] };
  };
  const items = MAIN_MENU.links.map(toItem);
  const data = await gql(`{ menus(first: 50) { nodes { id handle title items { title type resourceId } } } }`);
  const found = data.menus.nodes.find((node) => node.handle === MAIN_MENU.handle);
  const same =
    found &&
    found.title === MAIN_MENU.title &&
    found.items.length === items.length &&
    items.every((item, i) => item.title === found.items[i].title && item.type === found.items[i].type && (item.resourceId ?? null) === (found.items[i].resourceId ?? null));
  if (same) return log(`menus: ${MAIN_MENU.handle} already matches`);
  const result = found
    ? await gql(
        `mutation($id: ID!, $title: String!, $handle: String, $items: [MenuItemUpdateInput!]!) { menuUpdate(id: $id, title: $title, handle: $handle, items: $items) { menu { id } userErrors { field message code } } }`,
        { id: found.id, title: MAIN_MENU.title, handle: MAIN_MENU.handle, items },
      )
    : await gql(
        `mutation($title: String!, $handle: String!, $items: [MenuItemCreateInput!]!) { menuCreate(title: $title, handle: $handle, items: $items) { menu { id } userErrors { field message code } } }`,
        { title: MAIN_MENU.title, handle: MAIN_MENU.handle, items },
      );
  check(`menu ${MAIN_MENU.handle}`, found ? result.menuUpdate : result.menuCreate);
  log(`menus: ${MAIN_MENU.handle} ${found ? 'updated' : 'created'}`);
}

// ---------------------------------------------------------------------------------------------
const steps = { files: seedFiles, collections: seedCollections, products: seedProducts, publish: seedPublish, pages: seedPages, menus: seedMenus };

try {
  log(`Seeding ${args.store} (Admin API ${args.version}): ${catalog.products.length} products, ${catalog.collections.length} collections`);
  for (const step of STEPS) if (args.only.has(step)) await steps[step]();
  log(`Done in ${calls} API calls.`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  rmSync(work, { recursive: true, force: true });
}
