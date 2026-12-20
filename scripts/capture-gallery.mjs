/**
 * Captures the gallery images on the landing page and the README screenshots from a
 * running build. Run after changing a section's look:
 *   npm run build && npm run start   (port 3102)
 *   npm run gallery:capture
 * Writes src/assets/gallery/<slug>.webp (1280x800) and docs/*.png.
 */
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const BASE_URL = (process.env.BASE_URL ?? 'http://localhost:3102').replace(/\/$/, '');
const SLUGS = ['split-hero', 'shop-the-look', 'before-after', 'testimonials', 'faq', 'comparison-table', 'marquee', 'countdown-bar'];
const out = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));

const browser = await chromium.launch();

const gallery = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
const page = await gallery.newPage();
for (const slug of SLUGS) {
  await page.goto(`${BASE_URL}/frame/${slug}`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  const png = await page.screenshot({ type: 'png' });
  await sharp(png).webp({ quality: 80, effort: 6 }).toFile(out(`src/assets/gallery/${slug}.webp`));
  console.log(`gallery: ${slug}`);
}
await gallery.close();

// Slab faces for the exploded page on the landing hero: each section alone (no context),
// in demo-template order, cropped to at most 400px of its 1280px-wide render.
const STACK = ['countdown-bar', 'split-hero', 'marquee', 'shop-the-look', 'before-after', 'testimonials', 'comparison-table', 'faq'];
const CROP = { 'split-hero': 760, 'shop-the-look': 520 };
const slabs = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
const slabPage = await slabs.newPage();
for (const slug of STACK) {
  await slabPage.goto(`${BASE_URL}/frame/${slug}`, { waitUntil: 'networkidle' });
  await slabPage.evaluate(() => document.fonts.ready);
  // Freeze CSS animation (the marquee) mid-loop so the capture is a clean single line.
  await slabPage.addStyleTag({ content: '*{animation-delay:-3s!important;animation-play-state:paused!important}' });
  await slabPage.waitForTimeout(400);
  const element = slabPage.locator('#ss-preview-root > .shopify-section');
  const png = await element.screenshot({ type: 'png' });
  const meta = await sharp(png).metadata();
  const height = Math.min(meta.height ?? 400, CROP[slug] ?? 420);
  await sharp(png)
    .extract({ left: 0, top: 0, width: meta.width ?? 1280, height })
    .resize({ width: 640 })
    .webp({ quality: 74, effort: 6 })
    .toFile(out(`src/assets/explode/${slug}.webp`));
  console.log(`slab: ${slug} ${meta.width}x${meta.height} -> 640x${Math.round(height / 2)}`);
}
await slabs.close();

const shots = [
  { path: '/', file: 'docs/landing.png', viewport: { width: 1440, height: 900 } },
  { path: '/sections/shop-the-look', file: 'docs/playground.png', viewport: { width: 1440, height: 900 } },
  { path: '/sections/faq', file: 'docs/playground-phone.png', viewport: { width: 390, height: 844 }, scale: 2 },
];
for (const shot of shots) {
  const context = await browser.newContext({ viewport: shot.viewport, deviceScaleFactor: shot.scale ?? 1 });
  const tab = await context.newPage();
  await tab.goto(`${BASE_URL}${shot.path}`, { waitUntil: 'networkidle' });
  await tab.evaluate(() => document.fonts.ready);
  await tab.waitForTimeout(800);
  const png = await tab.screenshot({ type: 'png' });
  await sharp(png).png({ compressionLevel: 9, palette: true, quality: 90 }).toFile(out(shot.file));
  console.log(`screenshot: ${shot.file}`);
  await context.close();
}

await browser.close();
