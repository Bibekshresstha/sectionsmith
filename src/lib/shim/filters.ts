import { Drop, toValue, type Liquid } from 'liquidjs';
import { escapeHtml, htmlAttributes, safeJson } from './escape';
import { FontDrop, fontFaceRule } from './fonts';
import { ColorSchemeDrop, ImageDrop, ImageUrlDrop, VideoDrop } from './drops';
import { formatMoney, stripTrailingZeros } from './money';
import { placeholderSvg } from './placeholders';

/** Keyword arguments arrive from LiquidJS as [key, value] pairs after the positional ones. */
type FilterArg = unknown;

/** LiquidJS literals (nil, empty, blank) arrive as Drops; the shim's own drops stay intact. */
function plain(value: unknown): unknown {
  const ownDrop =
    value instanceof ImageDrop ||
    value instanceof ImageUrlDrop ||
    value instanceof VideoDrop ||
    value instanceof ColorSchemeDrop ||
    value instanceof FontDrop;
  return value instanceof Drop && !ownDrop ? toValue(value) : value;
}

export function splitArgs(args: FilterArg[]): { positional: unknown[]; named: Record<string, unknown> } {
  const positional: unknown[] = [];
  const named: Record<string, unknown> = {};
  for (const arg of args) {
    if (Array.isArray(arg) && arg.length === 2 && typeof arg[0] === 'string') named[arg[0]] = plain(arg[1]);
    else positional.push(plain(arg));
  }
  return { positional, named };
}

export type ShimEnvironment = {
  locale: Record<string, unknown>;
  localeCode: string;
  moneyFormat: string;
  moneyWithCurrencyFormat: string;
  assetUrl: (filename: string) => string;
};

/** Default srcset widths, capped at the width requested in image_url (Shopify: "a smart set"). */
export const DEFAULT_WIDTHS = [352, 832, 1200, 1920, 2560];

function imageFrom(input: unknown): ImageDrop | null {
  if (input instanceof ImageDrop) return input;
  if (input instanceof ImageUrlDrop) return input.info.image;
  if (input && typeof input === 'object') {
    const record = input as Record<string, unknown>;
    if (record.featured_image instanceof ImageDrop) return record.featured_image;
    if (record.preview_image instanceof ImageDrop) return record.preview_image;
    if (record.image instanceof ImageDrop) return record.image;
  }
  return null;
}

function withParams(src: string, params: Record<string, string | number | null | undefined>): string {
  const query = Object.entries(params)
    .filter(([, value]) => value !== null && value !== undefined && value !== '')
    .map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`)
    .join('&');
  if (!query) return src;
  return `${src}${src.includes('?') ? '&' : '?'}${query}`;
}

function toNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.round(number) : null;
}

/** Output size after Shopify's CDN rules: never upscale, keep the aspect ratio unless cropped. */
export function outputSize(
  image: { width: number; height: number } | null,
  width: number | null,
  height: number | null,
  crop: string | null,
): { width: number | null; height: number | null } {
  if (!image) return { width, height };
  const ratio = image.width / image.height;
  if (width && height && crop) {
    const scale = Math.min(1, image.width / width, image.height / height);
    return { width: Math.round(width * scale), height: Math.round(height * scale) };
  }
  if (width && height) {
    const w = Math.min(width, image.width, Math.round(height * ratio));
    return { width: w, height: Math.round(w / ratio) };
  }
  if (width) {
    const w = Math.min(width, image.width);
    return { width: w, height: Math.round(w / ratio) };
  }
  if (height) {
    const h = Math.min(height, image.height);
    return { width: Math.round(h * ratio), height: h };
  }
  return { width: image.width, height: image.height };
}

export function imageUrl(input: unknown, named: Record<string, unknown>): ImageUrlDrop | string {
  const image = imageFrom(input);
  const src = image?.src ?? (typeof input === 'string' ? input : '');
  if (!src) return '';
  const width = toNumber(named.width);
  const height = toNumber(named.height);
  const crop = typeof named.crop === 'string' ? named.crop : null;
  const format = typeof named.format === 'string' ? named.format : null;
  const url = withParams(src, { width, height, crop: width && height ? crop : null, format });
  const size = outputSize(image, width, height, width && height ? crop : null);
  return new ImageUrlDrop(url, { image, width: size.width, height: size.height, crop });
}

export function imageTag(input: unknown, named: Record<string, unknown>): string {
  const drop = input instanceof ImageUrlDrop ? input : null;
  const url = drop ? drop.url : String(input ?? '');
  if (!url) return '';
  const image = drop?.info.image ?? null;
  const baseSrc = image?.src ?? url;
  const maxWidth = drop?.info.width ?? image?.width ?? null;
  const ratio = drop?.info.width && drop.info.height ? drop.info.height / drop.info.width : null;
  const cropped = Boolean(drop?.info.crop && drop.info.width && drop.info.height);

  let srcset: string | null = null;
  if ('srcset' in named) {
    srcset = named.srcset ? String(named.srcset) : null;
  } else if (maxWidth) {
    const requested =
      typeof named.widths === 'string'
        ? named.widths.split(',').map((value) => Number.parseInt(value.trim(), 10)).filter((value) => value > 0)
        : [...DEFAULT_WIDTHS, maxWidth];
    const widths = [...new Set(requested.filter((value) => value <= maxWidth))].sort((a, b) => a - b);
    if (widths.length > 0) {
      srcset = widths
        .map((width) => {
          const params: Record<string, number | string | null> = { width };
          if (cropped && ratio) {
            params.height = Math.round(width * ratio);
            params.crop = drop?.info.crop ?? null;
          }
          return `${withParams(baseSrc, params)} ${width}w`;
        })
        .join(', ');
    }
  }

  const width = 'width' in named ? named.width : drop?.info.width;
  const height = 'height' in named ? named.height : drop?.info.height;
  const alt = 'alt' in named ? named.alt : (image?.alt ?? '');

  const passthrough: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(named)) {
    if (['width', 'height', 'alt', 'widths', 'srcset', 'preload', 'sizes', 'class', 'loading', 'fetchpriority'].includes(key)) continue;
    passthrough[key.replace(/_/g, '-')] = value;
  }

  const rest = htmlAttributes({
    srcset,
    width: width ?? undefined,
    height: height ?? undefined,
    loading: named.loading,
    fetchpriority: named.fetchpriority,
    sizes: named.sizes,
    class: named.class,
    ...passthrough,
  });
  // alt is always written, even when empty: decorative images need alt="".
  return `<img src="${escapeHtml(url)}" alt="${escapeHtml(alt ?? '')}"${rest ? ` ${rest}` : ''}>`;
}

export function translate(environment: ShimEnvironment, key: unknown, named: Record<string, unknown>): string {
  const path = String(key ?? '');
  let value: unknown = environment.locale;
  for (const part of path.split('.')) {
    value = value && typeof value === 'object' ? (value as Record<string, unknown>)[part] : undefined;
  }
  if (typeof value !== 'string') return `translation missing: ${environment.localeCode}.${path}`;
  const interpolated = value.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, name: string) =>
    name in named ? String(named[name] ?? '') : match,
  );
  return path.endsWith('_html') ? interpolated : escapeHtml(interpolated);
}

export function videoTag(input: unknown, named: Record<string, unknown>): string {
  if (!(input instanceof VideoDrop)) return '';
  const poster = input.preview_image
    ? (() => {
        const size = typeof named.image_size === 'string' ? named.image_size : '';
        const [width, height] = size.split('x').map((value) => toNumber(value));
        const result = imageUrl(input.preview_image, { width, height });
        return typeof result === 'string' ? result : result.url;
      })()
    : undefined;
  const flags: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(named)) {
    if (key === 'image_size') continue;
    flags[key] = value;
  }
  const sources = input.sources
    .map((source) => `<source src="${escapeHtml(source.url)}" type="${escapeHtml(source.mime_type)}">`)
    .join('');
  const attributes = htmlAttributes({ ...flags, poster });
  return `<video ${attributes}>${sources}<img src="${escapeHtml(poster ?? '')}" alt="${escapeHtml(input.alt)}"></video>`;
}

export function handleize(input: unknown): string {
  return String(input ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function registerShopifyFilters(engine: Liquid, environment: ShimEnvironment): void {
  engine.registerFilter('image_url', (input: unknown, ...args: FilterArg[]) => imageUrl(input, splitArgs(args).named));
  engine.registerFilter('image_tag', (input: unknown, ...args: FilterArg[]) => imageTag(input, splitArgs(args).named));
  engine.registerFilter('placeholder_svg_tag', (name: unknown, className?: unknown) =>
    placeholderSvg(String(name ?? 'image'), className ? String(className) : ''),
  );
  engine.registerFilter('money', (input: unknown) => formatMoney(input, environment.moneyFormat));
  engine.registerFilter('money_with_currency', (input: unknown) => formatMoney(input, environment.moneyWithCurrencyFormat));
  engine.registerFilter('money_without_currency', (input: unknown) => formatMoney(input, '{{amount}}'));
  engine.registerFilter('money_without_trailing_zeros', (input: unknown) =>
    stripTrailingZeros(formatMoney(input, environment.moneyFormat)),
  );
  engine.registerFilter('t', (key: unknown, ...args: FilterArg[]) => translate(environment, key, splitArgs(args).named));
  engine.registerFilter('asset_url', (filename: unknown) => environment.assetUrl(String(filename ?? '')));
  engine.registerFilter('stylesheet_tag', (url: unknown, ...args: FilterArg[]) => {
    const media = splitArgs(args).named.media ?? 'all';
    return `<link href="${escapeHtml(url)}" rel="stylesheet" type="text/css" media="${escapeHtml(media)}">`;
  });
  engine.registerFilter('script_tag', (url: unknown) => `<script src="${escapeHtml(url)}" type="text/javascript"></script>`);
  engine.registerFilter('video_tag', (input: unknown, ...args: FilterArg[]) => videoTag(input, splitArgs(args).named));
  engine.registerFilter('font_face', (font: unknown, ...args: FilterArg[]) => {
    if (!(font instanceof FontDrop)) return '';
    const display = splitArgs(args).named.font_display;
    return fontFaceRule(font, typeof display === 'string' ? display : 'swap');
  });
  engine.registerFilter('font_modify', (font: unknown, property: unknown, value: unknown) =>
    font instanceof FontDrop ? font.modify(String(property), String(value)) : null,
  );
  engine.registerFilter('font_url', (font: unknown) => (font instanceof FontDrop ? (font.fileUrl() ?? '') : ''));
  engine.registerFilter('json', (input: unknown) => safeJson(input instanceof ImageUrlDrop ? input.url : input));
  engine.registerFilter('handleize', handleize);
  engine.registerFilter('handle', handleize);
}
