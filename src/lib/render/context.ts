import type { Catalog } from '../catalog/types';
import { ColorSchemeDrop, ImageDrop, VideoDrop, toLiquidCollection, toLiquidProduct } from '../shim/drops';
import { fontFromHandle } from '../shim/fonts';
import { resolveImageRef, resolveUrl, resolveVideoRef } from '../samples';
import { blockSchema } from '../theme/schema';
import {
  isInputSetting,
  type InputSetting,
  type SectionSchema,
  type SectionState,
  type SettingSchema,
  type SettingValue,
} from '../theme/types';

export type ThemeData = {
  /** settings_schema.json */
  settingsSchema: Array<{ name: string; settings?: SettingSchema[] }>;
  /** The current preset of settings_data.json. */
  settingsData: Record<string, unknown>;
};

export type RenderData = {
  catalog: Catalog;
  theme: ThemeData;
};

type SchemeData = Record<string, { settings: Record<string, string> }>;

function colorSchemes(theme: ThemeData): ColorSchemeDrop[] {
  const schemes = (theme.settingsData.color_schemes ?? {}) as SchemeData;
  return Object.entries(schemes).map(([id, scheme]) => new ColorSchemeDrop(id, scheme.settings ?? {}));
}

export function findScheme(theme: ThemeData, id: unknown): ColorSchemeDrop | null {
  const schemes = colorSchemes(theme);
  return schemes.find((scheme) => scheme.id === id) ?? schemes[0] ?? null;
}

/** Turns a stored setting value into what Liquid sees: drops for media and resources. */
export function resolveSetting(setting: InputSetting, value: SettingValue, data: RenderData): unknown {
  switch (setting.type) {
    case 'image_picker': {
      const image = resolveImageRef(value, data.catalog);
      return image ? new ImageDrop(image) : null;
    }
    case 'video': {
      const video = resolveVideoRef(value);
      if (!video) return null;
      const poster = resolveImageRef(video.posterRef, data.catalog);
      return new VideoDrop(
        video.ref,
        video.alt,
        [{ url: video.src, mime_type: 'video/mp4', format: 'mp4', width: video.width, height: video.height }],
        poster ? new ImageDrop(poster) : null,
      );
    }
    case 'product': {
      const product = data.catalog.products.find((entry) => entry.handle === value);
      return product ? toLiquidProduct(product) : null;
    }
    case 'collection': {
      const collection = data.catalog.collections.find((entry) => entry.handle === value);
      return collection ? toLiquidCollection(collection, data.catalog.products) : null;
    }
    case 'color_scheme':
      return findScheme(data.theme, value);
    case 'font_picker':
      return fontFromHandle(typeof value === 'string' ? value : null);
    case 'url':
      return resolveUrl(value);
    case 'range':
    case 'number':
      return value === null || value === '' ? null : Number(value);
    case 'checkbox':
      return value === true || value === 'true';
    default:
      return value === '' ? null : value;
  }
}

export function resolveSettings(
  schemaSettings: SettingSchema[] = [],
  values: Record<string, SettingValue>,
  data: RenderData,
): Record<string, unknown> {
  const resolved: Record<string, unknown> = {};
  for (const setting of schemaSettings) {
    if (!isInputSetting(setting)) continue;
    resolved[setting.id] = resolveSetting(setting, values[setting.id] ?? null, data);
  }
  return resolved;
}

/** What `block.shopify_attributes` prints in the theme editor. */
export function shopifyAttributes(id: string, type: string): string {
  const payload = JSON.stringify({ id, type }).replace(/"/g, '&quot;');
  return `data-shopify-editor-block="${payload}"`;
}

export function buildSectionObject(schema: SectionSchema, state: SectionState, data: RenderData, index = 1) {
  return {
    id: state.id,
    index,
    index0: index - 1,
    location: 'template',
    settings: resolveSettings(schema.settings, state.settings, data),
    blocks: state.blocks.map((block) => ({
      id: block.id,
      type: block.type,
      settings: resolveSettings(blockSchema(schema, block.type)?.settings, block.settings, data),
      shopify_attributes: shopifyAttributes(block.id, block.type),
    })),
  };
}

/** The global `settings` object: theme settings from settings_data.json. */
export function buildThemeSettings(theme: ThemeData): Record<string, unknown> {
  const settings: Record<string, unknown> = {};
  for (const group of theme.settingsSchema) {
    for (const setting of group.settings ?? []) {
      if (!isInputSetting(setting)) continue;
      const stored = (theme.settingsData[setting.id] ?? setting.default ?? null) as SettingValue;
      settings[setting.id] =
        setting.type === 'color_scheme_group' ? colorSchemes(theme) : resolveSetting(setting, stored, { catalog: EMPTY_CATALOG, theme });
    }
  }
  return settings;
}

const EMPTY_CATALOG: Catalog = {
  shop: { name: '', currency: 'USD', money_format: '${{amount}}', money_with_currency_format: '${{amount}} USD' },
  products: [],
  collections: [],
  fetchedAt: '',
};

export function buildGlobals(data: RenderData) {
  return {
    shop: {
      name: data.catalog.shop.name,
      currency: data.catalog.shop.currency,
      money_format: data.catalog.shop.money_format,
      url: 'https://sectionsmith.example',
      permanent_domain: 'sectionsmith.myshopify.com',
    },
    settings: buildThemeSettings(data.theme),
    request: {
      locale: { iso_code: 'en', primary: true },
      design_mode: true,
      visual_preview_mode: false,
      page_type: 'index',
      host: 'sectionsmith.example',
    },
    routes: {
      root_url: '/',
      all_products_collection_url: '/collections/all',
      collections_url: '/collections',
      cart_url: '/cart',
      search_url: '/search',
      account_url: '/account',
    },
    template: { name: 'index', suffix: null, directory: null },
    canonical_url: 'https://sectionsmith.example/',
    page_title: data.catalog.shop.name,
    page_description: null,
    content_for_header: '',
  };
}
