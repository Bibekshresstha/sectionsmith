import beforeAfter from './before-after.webp';
import comparisonTable from './comparison-table.webp';
import countdownBar from './countdown-bar.webp';
import faq from './faq.webp';
import marquee from './marquee.webp';
import shopTheLook from './shop-the-look.webp';
import splitHero from './split-hero.webp';
import testimonials from './testimonials.webp';

/** Screenshots of each section's preview frame, made by scripts/capture-gallery.mjs. */
export const GALLERY = {
  'split-hero': splitHero,
  'shop-the-look': shopTheLook,
  'before-after': beforeAfter,
  testimonials,
  faq,
  'comparison-table': comparisonTable,
  marquee,
  'countdown-bar': countdownBar,
} as const;
