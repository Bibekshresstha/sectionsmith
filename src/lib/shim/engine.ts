import { Liquid } from 'liquidjs';
import { registerShopifyFilters, type ShimEnvironment } from './filters';
import { registerShopifyTags } from './tags';

export type ShopifyEngineOptions = {
  /** Snippet name (no extension) -> Liquid source. Used by {% render %}. */
  snippets: Record<string, string>;
  /** Parsed locales/en.default.json. */
  locale: Record<string, unknown>;
  localeCode?: string;
  moneyFormat?: string;
  moneyWithCurrencyFormat?: string;
  /** Maps an asset filename to the URL the preview can load it from. */
  assetUrl?: (filename: string) => string;
};

/**
 * A LiquidJS engine with the Shopify-only tags and filters the pack uses.
 * Same code on the server (build-time first render) and in the browser (live edits).
 */
export function createShopifyEngine(options: ShopifyEngineOptions): Liquid {
  const templates = Object.fromEntries(
    Object.entries(options.snippets).map(([name, source]) => [`${name}.liquid`, source]),
  );
  const engine = new Liquid({
    templates,
    extname: '.liquid',
    cache: true,
    strictFilters: true,
    jsTruthy: false,
    timezoneOffset: 0,
    relativeReference: false,
  });
  const environment: ShimEnvironment = {
    locale: options.locale,
    localeCode: options.localeCode ?? 'en',
    moneyFormat: options.moneyFormat ?? '${{amount}}',
    moneyWithCurrencyFormat: options.moneyWithCurrencyFormat ?? '${{amount}} USD',
    assetUrl: options.assetUrl ?? ((filename) => `/theme/assets/${filename}`),
  };
  registerShopifyTags(engine);
  registerShopifyFilters(engine, environment);
  return engine;
}
