/**
 * Presentation data for the eight sections: URL slug, one-line summary and the
 * accessibility notes shown in the playground and README. The section files themselves
 * stay the single source of truth for schema and markup.
 */
export type SectionMeta = {
  handle: string;
  slug: string;
  title: string;
  summary: string;
  /** What makes it work for keyboard and screen-reader users. */
  accessibility: string[];
  /** True when the section ships no JavaScript of its own. */
  noJs?: boolean;
  /** Demo-template sections shown under it in the preview, so short bars sit on a real page. */
  contextAfter?: string[];
};

export const SECTIONS: SectionMeta[] = [
  {
    handle: 'ss-split-hero',
    slug: 'split-hero',
    title: 'Split hero',
    summary: 'Image or video beside a heading, text and two buttons, with an optional overlay.',
    accessibility: [
      'Background video never autoplays for visitors who prefer reduced motion, and always has a pause button.',
      'Heading level is a setting, so the page keeps one H1.',
      'The first-screen image loads eagerly with fetchpriority="high"; later copies lazy-load.',
    ],
  },
  {
    handle: 'ss-shop-the-look',
    slug: 'shop-the-look',
    title: 'Shop the look',
    summary: 'A room photo with numbered hotspots that open product cards.',
    accessibility: [
      'Each hotspot is a native <details> disclosure: Enter, Space, click and tap all work before JavaScript loads.',
      'Hotspot names include the product ("1: Belgian Linen Sectional Sofa"), not just a number.',
      'Escape closes the open card and returns focus to its hotspot.',
      'On phones, cards dock to the bottom of the image instead of running off-screen.',
    ],
  },
  {
    handle: 'ss-before-after',
    slug: 'before-after',
    title: 'Before and after',
    summary: 'Drag-to-compare images driven by a real range input.',
    accessibility: [
      'The divider is an <input type="range">: arrow keys, Home and End work, and screen readers hear the value.',
      'aria-valuetext reads in words ("55% Closed, 45% Open"), not just a number.',
      'A visible focus ring sits on the handle even though the input itself is transparent.',
    ],
  },
  {
    handle: 'ss-testimonials',
    slug: 'testimonials',
    title: 'Testimonials',
    summary: 'Scroll-snap carousel with star ratings and optional autoplay.',
    accessibility: [
      'Follows the WAI-APG carousel pattern: labelled region, "1 of 4" slide labels, previous and next buttons.',
      'Autoplay pauses on hover and focus, has a stop button, and never starts for reduced-motion visitors.',
      'End-of-track buttons use aria-disabled so keyboard focus is never lost.',
      'Star ratings are one image with text ("Rated 5 out of 5").',
    ],
  },
  {
    handle: 'ss-faq',
    slug: 'faq',
    title: 'FAQ',
    summary: 'Native accordion that opens one answer at a time, with FAQPage structured data.',
    noJs: true,
    accessibility: [
      'Built on <details> and <summary>, so expand and collapse are announced with no ARIA.',
      'One-at-a-time behaviour uses the native name attribute: zero JavaScript on the storefront.',
      'FAQPage JSON-LD skips questions without an answer and escapes HTML safely.',
    ],
  },
  {
    handle: 'ss-comparison-table',
    slug: 'comparison-table',
    title: 'Comparison table',
    summary: 'Us-versus-them table with real table semantics.',
    noJs: true,
    accessibility: [
      'A real <table> with column and row headers, so each cell is announced with its feature and brand.',
      'Ticks and crosses carry hidden text: "Yes", "No", "Partly".',
      'On small screens it scrolls inside a labelled, focusable region with the feature column pinned.',
    ],
  },
  {
    handle: 'ss-marquee',
    slug: 'marquee',
    title: 'Marquee',
    summary: 'Scrolling messages or logos with a pause button.',
    contextAfter: ['ss-shop-the-look'],
    accessibility: [
      'Always has a pause button, as moving content must be stoppable (WCAG 2.2.2).',
      'With reduced motion it stands still and wraps onto lines.',
      'The duplicate copy used for the seamless loop is aria-hidden and inert, so nothing is read or focused twice.',
    ],
  },
  {
    handle: 'ss-countdown-bar',
    slug: 'countdown-bar',
    title: 'Countdown bar',
    summary: 'Announcement bar that counts down in the store timezone, then hides itself.',
    contextAfter: ['ss-split-hero'],
    accessibility: [
      'Ticking digits are hidden from screen readers; a plain summary ("Ends in 9 days, 4 hours") updates once a minute.',
      'Without JavaScript it shows the end date as text.',
      'The close button has a name and hides the bar for the rest of the session.',
    ],
  },
];

export function sectionBySlug(slug: string): SectionMeta | undefined {
  return SECTIONS.find((section) => section.slug === slug);
}

export function sectionByHandle(handle: string): SectionMeta | undefined {
  return SECTIONS.find((section) => section.handle === handle);
}
