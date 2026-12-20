import beforeAfter from './before-after.webp';
import comparisonTable from './comparison-table.webp';
import countdownBar from './countdown-bar.webp';
import faq from './faq.webp';
import marquee from './marquee.webp';
import shopTheLook from './shop-the-look.webp';
import splitHero from './split-hero.webp';
import testimonials from './testimonials.webp';

/**
 * Slab faces for the exploded page: each section rendered alone at 1280px, cropped and
 * stored at 640px wide, in the order of templates/index.json. Made by capture-gallery.mjs.
 */
export const EXPLODE_STACK = [
  { slug: 'countdown-bar', image: countdownBar },
  { slug: 'split-hero', image: splitHero },
  { slug: 'marquee', image: marquee },
  { slug: 'shop-the-look', image: shopTheLook },
  { slug: 'before-after', image: beforeAfter },
  { slug: 'testimonials', image: testimonials },
  { slug: 'comparison-table', image: comparisonTable },
  { slug: 'faq', image: faq },
] as const;
