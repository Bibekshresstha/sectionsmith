import { zipSync, strToU8 } from "fflate";
import { cacheLife } from "next/cache";
import { createHighlighter } from "shiki";
import { getBuildTime, getCatalog } from "../catalog/get-catalog.server";
import type { Catalog } from "../catalog/types";
import type { RenderData } from "../render/context";
import { evaluateVisibility, renderSection } from "../render/render";
import { sampleImages, SAMPLE_VIDEOS } from "../samples";
import {
  sectionByHandle,
  sectionBySlug,
  type SectionMeta,
} from "../sections-meta";
import { createShopifyEngine } from "../shim/engine";
import {
  getSectionFile,
  loadTheme,
  localeFragment,
  type SectionFile,
} from "../theme/load.server";
import { blockSchema, presetState } from "../theme/schema";
import type { SectionState } from "../theme/types";
import { CODE_BACKGROUND, sectionsmithCodeTheme } from "./code-theme";
import { buildFrameDocument } from "./frame";
import { demoState, withLiveDemoDate } from "./state";

export async function getRenderData(): Promise<RenderData> {
  const theme = loadTheme();
  return {
    catalog: await getCatalog(),
    theme: {
      settingsSchema: theme.settingsSchema,
      settingsData: theme.settingsData,
    },
  };
}

function serverEngine(catalog: Catalog) {
  const theme = loadTheme();
  return createShopifyEngine({
    snippets: theme.snippets,
    locale: theme.locale,
    moneyFormat: catalog.shop.money_format,
    moneyWithCurrencyFormat: catalog.shop.money_with_currency_format,
  });
}

export type ResolvedSection = { meta: SectionMeta; file: SectionFile };

export function resolveSection(slug: string): ResolvedSection | null {
  const meta = sectionBySlug(slug);
  const file = meta
    ? loadTheme().sections.find((entry) => entry.handle === meta.handle)
    : undefined;
  return meta && file ? { meta, file } : null;
}

/** The state the playground opens with: the demo content from templates/index.json. */
export async function getInitialState(
  file: SectionFile,
): Promise<SectionState> {
  const state = demoState(file.schema, loadTheme().template, file.handle);
  return withLiveDemoDate(state, new Date(await getBuildTime()));
}

export function getPresetState(
  file: SectionFile,
  sectionId: string,
): SectionState {
  return presetState(file.schema, file.handle, sectionId);
}

function requireSection(handle: string): SectionFile {
  const file = getSectionFile(handle);
  if (!file) throw new Error(`Unknown section ${handle}`);
  return file;
}

/**
 * First render of a section, done once at build time and cached with the page. Cached
 * because Liquid's `'now' | date` (countdown bar) reads the clock, which Next.js only
 * allows inside "use cache" while prerendering.
 */
export async function getInitialRender(handle: string) {
  "use cache";
  cacheLife("max");
  const file = requireSection(handle);
  const data = await getRenderData();
  const engine = serverEngine(data.catalog);
  const state = await getInitialState(file);
  const html = await renderSection({
    engine,
    source: file.source,
    schema: file.schema,
    state,
    data,
  });
  return {
    state,
    html,
    visibility: evaluateVisibility(engine, file.schema, state),
  };
}

export async function getFrameDocument(handle: string): Promise<string> {
  "use cache";
  cacheLife("max");
  const file = requireSection(handle);
  const data = await getRenderData();
  const { html } = await getInitialRender(handle);
  const context = (sectionByHandle(handle)?.contextAfter ?? []).map(
    requireSection,
  );
  const contextHtml = await Promise.all(
    context.map(async (entry) => (await getInitialRender(entry.handle)).html),
  );
  return buildFrameDocument({
    engine: serverEngine(data.catalog),
    layout: loadTheme().layout,
    data,
    sectionHtml: html,
    stylesheet: [
      file.stylesheet,
      ...context.map((entry) => entry.stylesheet),
    ].join("\n"),
    javascript: [file.javascript, ...context.map((entry) => entry.javascript)]
      .filter(Boolean)
      .join("\n"),
    contextAfterHtml: contextHtml.join(""),
  });
}

/** Everything the browser needs to re-render the section after an edit. */
export async function getRuntimeBundle(file: SectionFile) {
  const theme = loadTheme();
  const catalog = await getCatalog();
  return {
    handle: file.handle,
    source: file.source,
    snippets: Object.fromEntries(
      file.snippets.map((name) => [name, theme.snippets[name]]),
    ),
    locale: theme.locale,
    data: {
      catalog: {
        ...catalog,
        products: catalog.products.map((product) => ({
          ...product,
          description: "",
        })),
      },
      theme: {
        settingsSchema: theme.settingsSchema,
        settingsData: theme.settingsData,
      },
    } satisfies RenderData,
  };
}

export type RuntimeBundle = Awaited<ReturnType<typeof getRuntimeBundle>>;

/** Lists, labels and thumbnails for the image, video, product and scheme pickers. */
export async function getPickerData() {
  const catalog = await getCatalog();
  const theme = loadTheme();
  const thumb = (src: string) =>
    `${src}${src.includes("?") ? "&" : "?"}width=160`;
  const schemes = Object.entries(
    (theme.settingsData.color_schemes ?? {}) as Record<
      string,
      { settings: Record<string, string> }
    >,
  ).map(([id, scheme], index) => ({
    id,
    name: `Scheme ${index + 1}`,
    background: scheme.settings.background ?? "#FFFFFF",
    text: scheme.settings.text ?? "#000000",
    accent: scheme.settings.accent ?? scheme.settings.text ?? "#000000",
    button: scheme.settings.button ?? scheme.settings.text ?? "#000000",
  }));
  return {
    images: sampleImages(catalog).map((image) => ({
      ref: image.ref,
      thumb: thumb(image.src),
      alt: image.alt,
    })),
    videos: SAMPLE_VIDEOS.map((video) => ({
      ref: video.ref,
      label: video.label,
    })),
    products: catalog.products.map((product) => ({
      handle: product.handle,
      title: product.title,
      thumb: product.images[0] ? thumb(product.images[0].src) : null,
      price: product.price,
    })),
    collections: catalog.collections.map((collection) => ({
      handle: collection.handle,
      title: collection.title,
    })),
    schemes,
    catalogSource: catalog.source ?? "fallback",
  };
}

export type PickerData = Awaited<ReturnType<typeof getPickerData>>;

export type CodeFile = {
  path: string;
  language: string;
  source: string;
  html: string;
  note?: string;
};

function languageFor(path: string): string {
  if (path.endsWith(".liquid")) return "liquid";
  if (path.endsWith(".css")) return "css";
  if (path.endsWith(".js")) return "javascript";
  return "json";
}

/** The files a section needs, in install order: section, snippets, assets, locale strings. */
export function sectionFiles(
  file: SectionFile,
): Array<{ path: string; source: string; note?: string }> {
  const theme = loadTheme();
  const fragment = {
    sectionsmith: (localeFragment(file.localeKeys, theme.locale).sectionsmith ??
      {}) as unknown,
  };
  return [
    { path: file.path, source: file.source },
    ...file.snippets.map((name) => ({
      path: `snippets/${name}.liquid`,
      source: theme.snippets[name],
    })),
    ...file.assets.map((name) => ({
      path: `assets/${name}`,
      source: theme.assets[name],
    })),
    {
      path: "locales/en.default.json",
      source: `${JSON.stringify(fragment, null, 2)}\n`,
      note: "Merge these keys into your theme’s locales/en.default.json. Do not replace the whole file.",
    },
  ];
}

let highlighterPromise: ReturnType<typeof createHighlighter> | null = null;

function highlighter() {
  highlighterPromise ??= createHighlighter({
    themes: [sectionsmithCodeTheme],
    langs: ["liquid", "css", "javascript", "json"],
  });
  return highlighterPromise;
}

export async function highlight(
  source: string,
  language: string,
): Promise<string> {
  const shiki = await highlighter();
  return shiki
    .codeToHtml(source, { lang: language, theme: "sectionsmith" })
    .replace(
      `background-color:${CODE_BACKGROUND.toLowerCase()}`,
      "background-color:transparent",
    );
}

/** Highlighted once per build: Shiki loads grammars asynchronously, so cache it with the route. */
export async function getCodeFiles(handle: string): Promise<CodeFile[]> {
  "use cache";
  cacheLife("max");
  const file = requireSection(handle);
  return Promise.all(
    sectionFiles(file).map(async (entry) => {
      const language = languageFor(entry.path);
      return {
        ...entry,
        language,
        html: await highlight(entry.source, language),
      };
    }),
  );
}

export function buildZip(file: SectionFile): Uint8Array {
  const all = sectionFiles(file);
  const locale = all.find((entry) => entry.path === "locales/en.default.json");
  // Sections whose storefront text all comes from settings ship no strings file.
  const hasStrings = locale ? localeHasKeys(locale.source) : false;
  const entries = Object.fromEntries(
    all
      .filter((entry) => entry.path !== "locales/en.default.json" || hasStrings)
      .map((entry) => [
        entry.path === "locales/en.default.json"
          ? "locales/en.default.sectionsmith.json"
          : entry.path,
        strToU8(entry.source),
      ]),
  );
  entries["README.txt"] = strToU8(
    [
      `Sectionsmith: ${file.schema.name}`,
      "",
      "Copy the folders into your theme (sections/, snippets/, assets/).",
      ...(hasStrings
        ? [
            "Then merge locales/en.default.sectionsmith.json into locales/en.default.json.",
            'Keep the "sectionsmith" object; do not replace your theme\'s locale file.',
          ]
        : []),
      "",
      "More: https://github.com/Bibekshresstha/sectionsmith",
      "",
    ].join("\n"),
  );
  return zipSync(entries, {
    level: 9,
    mtime: new Date("2026-12-18T00:00:00Z"),
  });
}

function localeHasKeys(json: string): boolean {
  try {
    const parsed = JSON.parse(json) as Record<string, unknown>;
    return Object.values(parsed).some(
      (value) =>
        value !== null &&
        typeof value === "object" &&
        Object.keys(value).length > 0,
    );
  } catch {
    return true;
  }
}

/** One line per block type for the playground's block list, like the editor's labels. */
export function blockLabelSetting(
  file: SectionFile,
  type: string,
): string | null {
  const definition = blockSchema(file.schema, type);
  const first = definition?.settings?.find((setting) =>
    ["text", "inline_richtext", "textarea", "product"].includes(setting.type),
  );
  return first?.id ?? null;
}
