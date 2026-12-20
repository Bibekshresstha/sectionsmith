import { Drop } from 'liquidjs';

/**
 * Fonts the preview frame can actually load. Shopify serves every font_picker font from
 * its CDN; the playground bundles only the two the demo theme uses (variable files, so
 * any weight works) and falls back to the generic family for anything else.
 */
const BUNDLED: Record<string, { family: string; fallback: string; normal: string; italic?: string }> = {
  dm_sans: {
    family: 'DM Sans',
    fallback: 'sans-serif',
    normal: '/preview-fonts/dm-sans-latin-wght-normal.woff2',
  },
  playfair_display: {
    family: 'Playfair Display',
    fallback: 'serif',
    normal: '/preview-fonts/playfair-display-latin-wght-normal.woff2',
    italic: '/preview-fonts/playfair-display-latin-wght-italic.woff2',
  },
};

const SERIF_HINTS = /(serif|playfair|lora|garamond|baskerville|fraunces|caslon|bodoni|merriweather)/;

export class FontDrop extends Drop {
  readonly family: string;
  readonly fallback_families: string;
  readonly style: 'normal' | 'italic';
  readonly weight: number;
  readonly system = false;
  readonly bundled: boolean;

  constructor(
    readonly handle: string,
    readonly familyKey: string,
    style: 'normal' | 'italic',
    weight: number,
  ) {
    super();
    const bundled = BUNDLED[familyKey];
    this.bundled = Boolean(bundled);
    this.family = bundled
      ? `"${bundled.family}"`
      : `"${familyKey.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())}"`;
    this.fallback_families = bundled?.fallback ?? (SERIF_HINTS.test(familyKey) ? 'serif' : 'sans-serif');
    this.style = style;
    this.weight = weight;
  }

  override valueOf(): string {
    return this.handle;
  }

  /** The woff2 file for this variant, or null when the playground doesn't bundle it. */
  fileUrl(): string | null {
    const bundled = BUNDLED[this.familyKey];
    if (!bundled) return null;
    return this.style === 'italic' ? (bundled.italic ?? null) : bundled.normal;
  }

  modify(property: string, value: string): FontDrop | null {
    if (property === 'weight') {
      const weights: Record<string, number> = { normal: 400, bold: 700, lighter: Math.max(100, this.weight - 300), bolder: Math.min(900, this.weight + 300) };
      const next = weights[value] ?? Number.parseInt(value.replace(/^[+-]/, ''), 10);
      if (!Number.isFinite(next)) return null;
      const weight = value.startsWith('+') ? this.weight + next : value.startsWith('-') ? this.weight - next : next;
      return fontFromParts(this.familyKey, this.style, Math.min(900, Math.max(100, weight)));
    }
    if (property === 'style') {
      const style = value === 'italic' || value === 'oblique' ? 'italic' : 'normal';
      return fontFromParts(this.familyKey, style, this.weight);
    }
    return null;
  }
}

function fontFromParts(familyKey: string, style: 'normal' | 'italic', weight: number): FontDrop {
  return new FontDrop(`${familyKey}_${style === 'italic' ? 'i' : 'n'}${Math.round(weight / 100)}`, familyKey, style, weight);
}

/** "playfair_display_n4" -> Playfair Display, normal, 400. */
export function fontFromHandle(handle: string | null | undefined): FontDrop | null {
  const match = /^([a-z0-9_]+?)_([ni])(\d)$/.exec(handle ?? '');
  if (!match) return null;
  return fontFromParts(match[1], match[2] === 'i' ? 'italic' : 'normal', Number(match[3]) * 100);
}

export function fontFaceRule(font: FontDrop, display = 'swap'): string {
  const file = font.fileUrl();
  if (!file) return `/* ${font.handle}: not bundled with the playground, falls back to ${font.fallback_families} */`;
  return `@font-face { font-family: ${font.family}; font-style: ${font.style}; font-weight: ${font.weight}; font-display: ${display}; src: url("${file}") format("woff2"); }`;
}
