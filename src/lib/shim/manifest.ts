/**
 * What the playground emulates of Shopify's Liquid, and where it differs. Rendered on
 * /shim and summarised in the README. Keep it honest: if it isn't listed, it isn't shimmed.
 */
export type ShimEntry = { name: string; does: string; differs?: string };

export const SHIM_TAGS: ShimEntry[] = [
  { name: 'schema', does: 'Parsed at build time into the settings panel. Renders nothing.' },
  {
    name: 'stylesheet',
    does: 'Read at build time from the section and its snippets and served in content_for_header.',
    differs: 'Shopify bundles every section’s stylesheet into one compiled file on every page. The preview includes only the sections on screen.',
  },
  {
    name: 'javascript',
    does: 'Read at build time and run once in the preview, wrapped in try/catch the way Shopify wraps compiled scripts.',
  },
  {
    name: 'style',
    does: 'Renders its Liquid inside <style data-shopify>.',
    differs: 'Shopify’s editor patches that tag in place for color and range changes. The playground re-renders the whole section instead.',
  },
  { name: 'doc', does: 'LiquidDoc headers on every snippet. Ignored at render time.', differs: 'Theme Check validates @param usage; the shim does not.' },
  {
    name: 'render',
    does: 'LiquidJS’s own render tag: isolated scope, with, for and as. section, settings, shop and request stay readable inside snippets, as on Shopify.',
  },
  {
    name: 'liquid, echo, if, unless, case, for, capture, assign, comment, raw',
    does: 'LiquidJS built-ins, compatible with Shopify for everything the pack uses.',
  },
];

export const SHIM_FILTERS: ShimEntry[] = [
  {
    name: 'image_url',
    does: 'Adds width, height, crop and format to the image URL. mock.shop images live on cdn.shopify.com, so the CDN really resizes them and serves AVIF or WebP.',
    differs: 'Shopify returns a protocol-relative URL on the store’s own domain. The shim keeps the absolute cdn.shopify.com URL. Output sizes follow Shopify’s rule of never upscaling.',
  },
  {
    name: 'image_tag',
    does: 'Builds src, srcset, sizes, width, height and alt, and passes loading, fetchpriority, class and any other argument through as an attribute. nil removes srcset, width or height.',
    differs: 'Without widths, the shim uses 352, 832, 1200, 1920 and 2560 (capped at the image width) as a stand-in for Shopify’s “smart” set. preload: true is ignored (Shopify sends a Link header) and focal points are not applied.',
  },
  { name: 'placeholder_svg_tag', does: 'Simple placeholder drawings for image, product, lifestyle and collection names.', differs: 'Original artwork, not Shopify’s illustrations.' },
  {
    name: 'money, money_with_currency, money_without_currency, money_without_trailing_zeros',
    does: 'Integer cents through the shop’s money format, with every Shopify amount placeholder ({{amount}}, {{amount_no_decimals}}, {{amount_with_comma_separator}} and the rest).',
  },
  {
    name: 't',
    does: 'Looks keys up in locales/en.default.json, interpolates {{ variables }}, escapes the result unless the key ends in _html, and prints “translation missing: en.key” like Shopify.',
    differs: 'English only. Pluralisation with count is not emulated, which is why the pack passes total instead.',
  },
  { name: 'asset_url', does: 'Points at /theme/assets/<file>, served straight from the theme folder.', differs: 'Shopify serves assets from its CDN with a ?v= cache-busting query.' },
  { name: 'stylesheet_tag, script_tag', does: 'The same markup Shopify prints.' },
  { name: 'video_tag', does: 'A <video> with the requested attributes and a poster sized by image_size.', differs: 'One MP4 source. Shopify also adds an HLS (m3u8) source when the video does not loop.' },
  {
    name: 'font_face, font_modify, font_url',
    does: 'Real @font-face rules for the theme’s two default fonts (DM Sans and Playfair Display, bundled as variable fonts).',
    differs: 'Any other font_picker handle falls back to a generic serif or sans-serif family.',
  },
  { name: 'json', does: 'JSON with <, > and & escaped as \\u sequences, as Shopify does, so JSON-LD can never close its <script> tag.' },
  {
    name: 'date',
    does: 'LiquidJS strftime, including "now".',
    differs: 'Runs in UTC. Shopify uses the store’s timezone and also accepts named formats from the locale file (format: "abbreviated_date").',
  },
  { name: 'handleize, handle', does: 'Shopify’s slug rules for ASCII text.' },
  {
    name: 'escape, default, append, times, divided_by, minus, at_most, at_least, strip, strip_html, newline_to_br, split',
    does: 'LiquidJS built-ins.',
  },
  { name: 'Anything else', does: 'Throws an “undefined filter” error (strictFilters), so a missing shim fails the tests instead of printing nothing.' },
];

export const SHIM_OBJECTS: ShimEntry[] = [
  {
    name: 'section',
    does: 'id (template--sectionsmith__<key>), index, index0, location, settings and blocks, built from the playground state.',
    differs: 'section.index is always 1, so the first-screen image rules (eager loading, fetchpriority="high") are what you see.',
  },
  {
    name: 'block',
    does: 'id, type, settings and shopify_attributes, which prints data-shopify-editor-block the way the theme editor does.',
    differs: 'On a live storefront Shopify prints nothing for shopify_attributes.',
  },
  {
    name: 'Setting values',
    does: 'image_picker resolves to an image from the sample library (shopify://shop_images/<product>-<n>.png), product and collection to catalog objects, color_scheme to a scheme that prints its id, video to a video, url turns shopify:// links into paths, and blank text becomes nil.',
    differs: 'Products carry the fields sections use (title, handle, url, price, compare_at_price, images, available, one variant), not metafields or options.',
  },
  { name: 'settings', does: 'Theme settings from config/settings_data.json: color schemes, fonts, page width, button radius.' },
  { name: 'shop', does: 'Name, currency and money format from the mock.shop catalog (Haven & Hearth, USD).' },
  { name: 'request', does: 'design_mode is true (the playground is an editor), locale en, page_type index.' },
  { name: 'routes', does: 'root_url, all_products_collection_url, collections_url, cart_url, search_url, account_url.' },
  {
    name: 'content_for_header',
    does: 'Sets window.Shopify.designMode and carries the compiled stylesheet and javascript blocks.',
    differs: 'Shopify’s also loads analytics, the preview bar and app scripts.',
  },
  {
    name: 'Theme editor events',
    does: 'shopify:section:unload and :load on every re-render, shopify:block:select and :deselect when you pick a block in the panel. The pack’s custom elements listen for them.',
  },
  { name: 'Not emulated', does: 'cart, customer, localization, all_products, metafields, forms, pagination, section groups and app blocks.' },
];
