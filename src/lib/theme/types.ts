/** The subset of Shopify's section schema the pack and the playground use. */

export type SettingValue = string | number | boolean | null;

export type SelectOption = { value: string; label: string; group?: string };

export type SettingSchema = {
  type: string;
  id?: string;
  label?: string;
  info?: string;
  default?: SettingValue;
  placeholder?: string;
  content?: string;
  options?: SelectOption[];
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  accept?: string[];
  visible_if?: string;
};

export type InputSetting = SettingSchema & { id: string };

export type BlockSchema = {
  type: string;
  name: string;
  limit?: number;
  settings?: SettingSchema[];
};

export type PresetBlock = { type: string; settings?: Record<string, SettingValue> };

export type Preset = {
  name: string;
  settings?: Record<string, SettingValue>;
  blocks?: PresetBlock[];
};

export type SectionSchema = {
  name: string;
  tag?: string;
  class?: string;
  limit?: number;
  settings?: SettingSchema[];
  blocks?: BlockSchema[];
  max_blocks?: number;
  presets?: Preset[];
  enabled_on?: { templates?: string[]; groups?: string[] };
  disabled_on?: { templates?: string[]; groups?: string[] };
};

/** Setting types that only label the editor sidebar and hold no value. */
export const SIDEBAR_TYPES = new Set(['header', 'paragraph']);

export function isInputSetting(setting: SettingSchema): setting is InputSetting {
  return !SIDEBAR_TYPES.has(setting.type) && typeof setting.id === 'string';
}

export type BlockState = {
  id: string;
  type: string;
  settings: Record<string, SettingValue>;
};

export type SectionState = {
  id: string;
  type: string;
  settings: Record<string, SettingValue>;
  blocks: BlockState[];
};

/** A section instance as it appears in a JSON template (templates/*.json). */
export type TemplateSection = {
  type: string;
  settings?: Record<string, SettingValue>;
  blocks?: Record<string, { type: string; settings?: Record<string, SettingValue> }>;
  block_order?: string[];
};

export type ThemeTemplate = {
  sections: Record<string, TemplateSection>;
  order: string[];
};
