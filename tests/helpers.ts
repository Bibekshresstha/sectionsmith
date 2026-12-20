import catalogJson from '@/data/catalog.json';
import type { Catalog } from '@/lib/catalog/types';
import type { RenderData } from '@/lib/render/context';
import { renderSection } from '@/lib/render/render';
import { createShopifyEngine } from '@/lib/shim/engine';
import { loadTheme, type SectionFile } from '@/lib/theme/load.server';
import type { SectionState } from '@/lib/theme/types';

export const catalog = catalogJson as Catalog;
export const theme = loadTheme();

export function engine() {
  return createShopifyEngine({
    snippets: theme.snippets,
    locale: theme.locale,
    moneyFormat: catalog.shop.money_format,
    moneyWithCurrencyFormat: catalog.shop.money_with_currency_format,
  });
}

export const data: RenderData = {
  catalog,
  theme: { settingsSchema: theme.settingsSchema, settingsData: theme.settingsData },
};

export function section(handle: string): SectionFile {
  const file = theme.sections.find((entry) => entry.handle === handle);
  if (!file) throw new Error(`No section ${handle}`);
  return file;
}

export function render(file: SectionFile, state: SectionState, liquid = engine()) {
  return renderSection({ engine: liquid, source: file.source, schema: file.schema, state, data });
}

/** Parses rendered HTML well enough for structural assertions in a Node test. */
export function count(html: string, pattern: RegExp): number {
  return (html.match(pattern) ?? []).length;
}
