import {
  isInputSetting,
  type BlockSchema,
  type BlockState,
  type SectionSchema,
  type SectionState,
  type SettingSchema,
  type SettingValue,
  type TemplateSection,
} from './types';

export class SchemaError extends Error {}

const rawTag = (name: string) =>
  new RegExp(`{%-?\\s*${name}\\s*-?%}([\\s\\S]*?){%-?\\s*end${name}\\s*-?%}`, 'g');

/** Contents of every `{% name %}...{% endname %}` block in a Liquid file. */
export function extractRawBlocks(source: string, name: 'schema' | 'stylesheet' | 'javascript'): string[] {
  return Array.from(source.matchAll(rawTag(name)), (match) => match[1]);
}

/** Parses the single `{% schema %}` JSON of a section file. */
export function parseSectionSchema(source: string, filename = 'section'): SectionSchema {
  const blocks = extractRawBlocks(source, 'schema');
  if (blocks.length === 0) throw new SchemaError(`${filename} has no {% schema %} tag`);
  if (blocks.length > 1) throw new SchemaError(`${filename} has ${blocks.length} {% schema %} tags; Shopify allows one`);
  let parsed: unknown;
  try {
    parsed = JSON.parse(blocks[0]);
  } catch (error) {
    throw new SchemaError(`${filename} has invalid schema JSON: ${(error as Error).message}`);
  }
  if (!parsed || typeof parsed !== 'object' || typeof (parsed as SectionSchema).name !== 'string') {
    throw new SchemaError(`${filename} schema needs a "name"`);
  }
  return parsed as SectionSchema;
}

/** Combined `{% stylesheet %}` CSS of a file (Shopify bundles these into one file). */
export function extractStylesheet(source: string): string {
  return extractRawBlocks(source, 'stylesheet').map((css) => css.trim()).join('\n');
}

export function extractJavascript(source: string): string {
  return extractRawBlocks(source, 'javascript').map((js) => js.trim()).join('\n');
}

/** The value Shopify gives a setting that was never set. */
export function settingDefault(setting: SettingSchema): SettingValue {
  if (setting.default !== undefined) return setting.default;
  switch (setting.type) {
    case 'checkbox':
      return false;
    case 'range':
    case 'number':
      return setting.type === 'range' ? (setting.min ?? 0) : null;
    case 'select':
    case 'radio':
      return setting.options?.[0]?.value ?? null;
    default:
      return null;
  }
}

export function defaultsFor(settings: SettingSchema[] = []): Record<string, SettingValue> {
  const values: Record<string, SettingValue> = {};
  for (const setting of settings) {
    if (isInputSetting(setting)) values[setting.id] = settingDefault(setting);
  }
  return values;
}

export function blockSchema(schema: SectionSchema, type: string): BlockSchema | undefined {
  return schema.blocks?.find((block) => block.type === type);
}

/** Section state built from the schema's first preset, the way "Add section" does. */
export function presetState(schema: SectionSchema, sectionType: string, sectionId: string): SectionState {
  const preset = schema.presets?.[0];
  const blocks: BlockState[] = (preset?.blocks ?? []).flatMap((presetBlock, index) => {
    const definition = blockSchema(schema, presetBlock.type);
    if (!definition) return [];
    return [
      {
        id: `${presetBlock.type}-${index + 1}`,
        type: presetBlock.type,
        settings: { ...defaultsFor(definition.settings), ...presetBlock.settings },
      },
    ];
  });
  return {
    id: sectionId,
    type: sectionType,
    settings: { ...defaultsFor(schema.settings), ...preset?.settings },
    blocks,
  };
}

/** Section state from a JSON template entry, with schema defaults filled in. */
export function templateState(schema: SectionSchema, entry: TemplateSection, sectionId: string): SectionState {
  const order = entry.block_order ?? Object.keys(entry.blocks ?? {});
  const blocks: BlockState[] = order.flatMap((blockId) => {
    const block = entry.blocks?.[blockId];
    const definition = block ? blockSchema(schema, block.type) : undefined;
    if (!block || !definition) return [];
    return [{ id: blockId, type: block.type, settings: { ...defaultsFor(definition.settings), ...block.settings } }];
  });
  return {
    id: sectionId,
    type: entry.type,
    settings: { ...defaultsFor(schema.settings), ...entry.settings },
    blocks,
  };
}

export type BlockAvailability = { type: string; name: string; allowed: boolean; reason?: string };

/** Which block types can still be added, honouring max_blocks and per-type limits. */
export function blockAvailability(schema: SectionSchema, blocks: BlockState[]): BlockAvailability[] {
  const total = blocks.length;
  const max = schema.max_blocks ?? 50;
  return (schema.blocks ?? []).map((definition) => {
    const used = blocks.filter((block) => block.type === definition.type).length;
    if (total >= max) return { type: definition.type, name: definition.name, allowed: false, reason: `Up to ${max} blocks` };
    if (definition.limit !== undefined && used >= definition.limit) {
      return { type: definition.type, name: definition.name, allowed: false, reason: `Up to ${definition.limit}` };
    }
    return { type: definition.type, name: definition.name, allowed: true };
  });
}

/** Snapshot a range value onto its step and bounds, as the theme editor does. */
export function clampRange(setting: SettingSchema, value: number): number {
  const min = setting.min ?? 0;
  const max = setting.max ?? 100;
  const step = setting.step ?? 1;
  const snapped = Math.round((value - min) / step) * step + min;
  return Math.min(max, Math.max(min, Number(snapped.toFixed(4))));
}
