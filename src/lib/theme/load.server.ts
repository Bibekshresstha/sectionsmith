import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { resolveAssets, resolveSnippets, translationKeys } from './deps';
import { extractJavascript, extractStylesheet, parseSectionSchema } from './schema';
import type { SectionSchema, SettingSchema, ThemeTemplate } from './types';

/**
 * Reads the installable theme in /theme at build time. The playground never keeps
 * copies of section files: everything it shows or renders comes from here.
 */

export const THEME_ROOT = path.join(process.cwd(), 'theme');

export type SectionFile = {
  /** Section type, e.g. "ss-faq". */
  handle: string;
  /** Path inside the theme, e.g. "sections/ss-faq.liquid". */
  path: string;
  source: string;
  schema: SectionSchema;
  /** CSS from {% stylesheet %} in the section and its snippets. */
  stylesheet: string;
  /** JS from {% javascript %} in the section and its snippets. */
  javascript: string;
  snippets: string[];
  assets: string[];
  localeKeys: string[];
};

export type ThemeFiles = {
  sections: SectionFile[];
  snippets: Record<string, string>;
  assets: Record<string, string>;
  layout: string;
  settingsSchema: Array<{ name: string; settings?: SettingSchema[] }>;
  settingsData: Record<string, unknown>;
  locale: Record<string, unknown>;
  template: ThemeTemplate;
};

const read = (...parts: string[]) => readFileSync(path.join(THEME_ROOT, ...parts), 'utf8');
const readJson = <T,>(...parts: string[]) => JSON.parse(read(...parts)) as T;
const list = (folder: string, extension: string) =>
  readdirSync(path.join(THEME_ROOT, folder))
    .filter((file) => file.endsWith(extension))
    .sort();

let cached: ThemeFiles | null = null;

export function loadTheme(): ThemeFiles {
  if (cached && process.env.NODE_ENV === 'production') return cached;

  const snippets = Object.fromEntries(
    list('snippets', '.liquid').map((file) => [file.replace(/\.liquid$/, ''), read('snippets', file)]),
  );
  const assets = Object.fromEntries(
    readdirSync(path.join(THEME_ROOT, 'assets'))
      .sort()
      .map((file) => [file, read('assets', file)]),
  );

  const sections = list('sections', '.liquid')
    .filter((file) => file.startsWith('ss-'))
    .map((file): SectionFile => {
      const source = read('sections', file);
      const handle = file.replace(/\.liquid$/, '');
      const snippetNames = resolveSnippets(source, snippets);
      const dependencySources = [source, ...snippetNames.map((name) => snippets[name] ?? '')];
      return {
        handle,
        path: `sections/${file}`,
        source,
        schema: parseSectionSchema(source, file),
        stylesheet: dependencySources.map(extractStylesheet).filter(Boolean).join('\n'),
        javascript: dependencySources.map(extractJavascript).filter(Boolean).join('\n'),
        snippets: snippetNames,
        assets: resolveAssets(source, snippetNames, snippets),
        localeKeys: translationKeys(dependencySources),
      };
    });

  const settingsDataFile = readJson<{ current: string | Record<string, unknown>; presets?: Record<string, Record<string, unknown>> }>(
    'config',
    'settings_data.json',
  );
  const settingsData =
    typeof settingsDataFile.current === 'string'
      ? (settingsDataFile.presets?.[settingsDataFile.current] ?? {})
      : settingsDataFile.current;

  cached = {
    sections,
    snippets,
    assets,
    layout: read('layout', 'theme.liquid'),
    settingsSchema: readJson('config', 'settings_schema.json'),
    settingsData,
    locale: readJson('locales', 'en.default.json'),
    template: readJson('templates', 'index.json'),
  };
  return cached;
}

export function getSectionFile(handle: string): SectionFile | undefined {
  return loadTheme().sections.find((section) => section.handle === handle);
}

/** The slice of en.default.json a section needs, for the install instructions. */
export function localeFragment(keys: string[], locale: Record<string, unknown>): Record<string, unknown> {
  const fragment: Record<string, unknown> = {};
  for (const key of keys) {
    const parts = key.split('.');
    let source: unknown = locale;
    let target = fragment;
    parts.forEach((part, index) => {
      source = source && typeof source === 'object' ? (source as Record<string, unknown>)[part] : undefined;
      if (index === parts.length - 1) {
        if (source !== undefined) target[part] = source;
      } else {
        target[part] = (target[part] as Record<string, unknown>) ?? {};
        target = target[part] as Record<string, unknown>;
      }
    });
  }
  return fragment;
}
