/**
 * Loads every page in Chromium, saves screenshots and reports console errors from the
 * page and the preview iframe. Usage:
 *   npm run build && npm run start      (port 3102)
 *   npm run verify:pages                 (or: BASE_URL=https://… npm run verify:pages)
 * Screenshots go to .verify/ (git-ignored).
 */
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const BASE_URL = (process.env.BASE_URL ?? 'http://localhost:3102').replace(/\/$/, '');
const OUT = new URL('../.verify/', import.meta.url);
const SLUGS = ['split-hero', 'shop-the-look', 'before-after', 'testimonials', 'faq', 'comparison-table', 'marquee', 'countdown-bar'];

const desktop = { width: 1366, height: 900 };
const phone = { width: 390, height: 844 };

const jobs = [
  { path: '/', name: 'landing', viewport: desktop, fullPage: true },
  { path: '/', name: 'landing', viewport: phone, fullPage: true },
  { path: '/shim', name: 'shim', viewport: desktop, fullPage: true },
  { path: '/shim', name: 'shim', viewport: phone, fullPage: false },
  ...SLUGS.map((slug) => ({ path: `/sections/${slug}`, name: `section-${slug}`, viewport: desktop })),
  { path: '/sections/shop-the-look', name: 'section-shop-the-look', viewport: phone },
  { path: '/sections/faq', name: 'section-faq', viewport: phone },
  ...SLUGS.map((slug) => ({ path: `/frame/${slug}`, name: `frame-${slug}`, viewport: { width: 1280, height: 800 }, fullPage: true })),
  ...SLUGS.map((slug) => ({ path: `/frame/${slug}`, name: `frame-${slug}`, viewport: phone, fullPage: true })),
];

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
const report = [];

for (const job of jobs) {
  const context = await browser.newContext({ viewport: job.viewport, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const problems = [];
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) problems.push(`${message.type()}: ${message.text()}`);
  });
  page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
  page.on('requestfailed', (request) => problems.push(`requestfailed: ${request.url()} ${request.failure()?.errorText}`));
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(`http ${response.status()}: ${response.url()}`);
  });

  await page.goto(`${BASE_URL}${job.path}`, { waitUntil: 'networkidle' });
  if (job.path.startsWith('/sections/')) {
    const frame = page.frameLocator('iframe[title^="Live preview"]');
    await frame.locator('#ss-preview-root').waitFor({ timeout: 15000 }).catch(() => problems.push('preview root not found'));
  }
  await page.waitForTimeout(600);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (overflow > 0) problems.push(`horizontal overflow: ${overflow}px`);

  const file = `${job.name}-${job.viewport.width}.png`;
  await page.screenshot({ path: fileURLToPath(new URL(file, OUT)), fullPage: Boolean(job.fullPage) });
  report.push({ page: job.path, viewport: `${job.viewport.width}x${job.viewport.height}`, screenshot: `.verify/${file}`, problems });
  await context.close();
}

await browser.close();

let failures = 0;
for (const entry of report) {
  const status = entry.problems.length === 0 ? 'ok ' : 'ERR';
  if (entry.problems.length) failures += 1;
  console.log(`${status} ${entry.viewport.padEnd(9)} ${entry.page.padEnd(28)} ${entry.screenshot}`);
  for (const problem of entry.problems) console.log(`      ${problem}`);
}
console.log(`\n${report.length} page loads, ${failures} with problems`);
process.exit(failures ? 1 : 0);
