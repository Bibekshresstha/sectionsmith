/**
 * Stand-ins for `placeholder_svg_tag`. Shopify ships its own illustrations; these are
 * simple original drawings with the same job: show the shape of missing media so a
 * freshly added section still looks deliberate.
 */

const FRAME = '<rect x="0" y="0" width="400" height="400" fill="none"/>';

const ART: Record<string, string> = {
  image:
    '<path d="M120 255l55-60 40 42 30-30 55 48" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round"/><circle cx="160" cy="160" r="18"/>',
  product:
    '<rect x="135" y="130" width="130" height="82" rx="6"/><rect x="150" y="212" width="12" height="70"/><rect x="238" y="212" width="12" height="70"/>',
  lifestyle:
    '<rect x="95" y="210" width="210" height="52" rx="10"/><rect x="95" y="176" width="40" height="86" rx="10"/><rect x="265" y="176" width="40" height="86" rx="10"/><rect x="110" y="262" width="10" height="26"/><rect x="280" y="262" width="10" height="26"/><path d="M300 120v56M285 120h30" stroke="currentColor" stroke-width="6"/>',
  collection:
    '<rect x="110" y="140" width="80" height="120" rx="4"/><rect x="210" y="140" width="80" height="120" rx="4" opacity=".6"/>',
};

export function placeholderSvg(name: string, className = ''): string {
  const key = name.startsWith('product')
    ? 'product'
    : name.startsWith('lifestyle') || name.startsWith('hero')
      ? 'lifestyle'
      : name.startsWith('collection')
        ? 'collection'
        : 'image';
  const classAttr = className ? ` class="${className.replace(/"/g, '&quot;')}"` : '';
  return `<svg${classAttr} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false" data-placeholder="${name}">${FRAME}${ART[key]}</svg>`;
}
