import type { Liquid, Template } from 'liquidjs';
import { escapeHtml } from '../shim/escape';
import { blockSchema } from '../theme/schema';
import type { SectionSchema, SectionState, SettingSchema } from '../theme/types';
import { buildGlobals, buildSectionObject, type RenderData } from './context';
import { visibilityKey } from './visibility-key';

const parsedCache = new WeakMap<Liquid, Map<string, Template[]>>();

function parsed(engine: Liquid, source: string): Template[] {
  let cache = parsedCache.get(engine);
  if (!cache) {
    cache = new Map();
    parsedCache.set(engine, cache);
  }
  let templates = cache.get(source);
  if (!templates) {
    templates = engine.parse(source);
    cache.set(source, templates);
  }
  return templates;
}

export type RenderSectionInput = {
  engine: Liquid;
  source: string;
  schema: SectionSchema;
  state: SectionState;
  data: RenderData;
  /** 1-based position on the page, as `section.index`. */
  index?: number;
};

/** Renders one section the way Shopify does, including its wrapper element. */
export async function renderSection({ engine, source, schema, state, data, index = 1 }: RenderSectionInput): Promise<string> {
  const section = buildSectionObject(schema, state, data, index);
  const globals = { ...buildGlobals(data), section };
  const inner = await engine.render(parsed(engine, source), {}, { globals });
  const tag = schema.tag ?? 'div';
  const className = ['shopify-section', schema.class].filter(Boolean).join(' ');
  const editorData = escapeHtml(JSON.stringify({ id: state.id, type: state.type }));
  return `<${tag} id="shopify-section-${escapeHtml(state.id)}" class="${escapeHtml(className)}" data-shopify-editor-section="${editorData}">${inner}</${tag}>`;
}

/** Renders layout/theme.liquid around some content, for the preview frame. */
export async function renderLayout(
  engine: Liquid,
  layoutSource: string,
  data: RenderData,
  contentForLayout: string,
  contentForHeader = '',
): Promise<string> {
  const globals = { ...buildGlobals(data), content_for_layout: contentForLayout, content_for_header: contentForHeader };
  return engine.render(parsed(engine, layoutSource), {}, { globals });
}

export { visibilityKey } from './visibility-key';

function evaluate(engine: Liquid, setting: SettingSchema, scope: Record<string, unknown>): boolean {
  if (!setting.visible_if) return true;
  try {
    return engine.parseAndRenderSync(setting.visible_if, scope).trim() === 'true';
  } catch {
    return true;
  }
}

/**
 * Evaluates every `visible_if` in the schema against the current values, with the real
 * Liquid engine, so the settings panel hides fields exactly when the theme editor would.
 */
export function evaluateVisibility(engine: Liquid, schema: SectionSchema, state: SectionState): Record<string, boolean> {
  const result: Record<string, boolean> = {};
  const sectionScope = { settings: state.settings };
  for (const setting of schema.settings ?? []) {
    if (setting.id && setting.visible_if) {
      result[visibilityKey(setting.id)] = evaluate(engine, setting, { section: sectionScope });
    }
  }
  for (const block of state.blocks) {
    for (const setting of blockSchema(schema, block.type)?.settings ?? []) {
      if (setting.id && setting.visible_if) {
        result[visibilityKey(setting.id, block.id)] = evaluate(engine, setting, {
          section: sectionScope,
          block: { settings: block.settings },
        });
      }
    }
  }
  return result;
}
