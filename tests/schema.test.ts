import { describe, expect, it } from 'vitest';
import { resolveSnippets, translationKeys } from '@/lib/theme/deps';
import {
  SchemaError,
  blockAvailability,
  clampRange,
  defaultsFor,
  extractJavascript,
  extractStylesheet,
  parseSectionSchema,
  presetState,
  templateState,
} from '@/lib/theme/schema';
import { isInputSetting, type SettingSchema } from '@/lib/theme/types';
import { section, theme } from './helpers';

const wrap = (json: string) => `<div></div>\n{% schema %}\n${json}\n{% endschema %}`;

describe('parseSectionSchema', () => {
  it('reads the JSON inside {% schema %}', () => {
    const schema = parseSectionSchema(wrap('{"name":"Test","settings":[{"type":"text","id":"t","label":"T"}]}'));
    expect(schema.name).toBe('Test');
    expect(schema.settings).toHaveLength(1);
  });

  it('accepts whitespace-control delimiters', () => {
    expect(parseSectionSchema('{%- schema -%}{"name":"X"}{%- endschema -%}').name).toBe('X');
  });

  it('rejects a file without a schema', () => {
    expect(() => parseSectionSchema('<div></div>', 'bare.liquid')).toThrow(SchemaError);
  });

  it('rejects two schema tags, as Shopify does', () => {
    expect(() => parseSectionSchema(wrap('{"name":"A"}') + wrap('{"name":"B"}'))).toThrow(/allows one/);
  });

  it('reports invalid JSON with the file name', () => {
    expect(() => parseSectionSchema(wrap('{"name": }'), 'broken.liquid')).toThrow(/broken\.liquid has invalid schema JSON/);
  });
});

describe('raw blocks', () => {
  it('collects {% stylesheet %} CSS without Liquid', () => {
    const css = extractStylesheet(section('ss-faq').source);
    expect(css).toContain('.ss-faq__item');
    expect(css).not.toMatch(/{{|{%/);
  });

  it('collects {% javascript %}', () => {
    expect(extractJavascript(section('ss-faq').source)).toContain('shopify:block:select');
    expect(extractJavascript(section('ss-marquee').source)).toBe('');
  });
});

describe('defaults and presets', () => {
  it('uses schema defaults, and false / min / first option when none is given', () => {
    const settings: SettingSchema[] = [
      { type: 'header', content: 'Ignored' },
      { type: 'checkbox', id: 'flag', label: 'Flag' },
      { type: 'range', id: 'size', label: 'Size', min: 4, max: 20 },
      { type: 'select', id: 'pick', label: 'Pick', options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }] },
      { type: 'text', id: 'title', label: 'Title', default: 'Hello' },
    ];
    expect(defaultsFor(settings)).toEqual({ flag: false, size: 4, pick: 'a', title: 'Hello' });
  });

  it('builds preset state with deterministic block ids and preset settings', () => {
    const faq = section('ss-faq');
    const state = presetState(faq.schema, 'ss-faq', 'faq-1');
    expect(state.blocks.map((block) => block.id)).toEqual(['question-1', 'question-2', 'question-3', 'question-4']);
    expect(state.blocks[1].settings.question).toBe('Can I return a piece?');
    expect(state.settings.one_at_a_time).toBe(true);
  });

  it('fills missing template settings from the schema', () => {
    const hero = section('ss-split-hero');
    const state = templateState(hero.schema, { type: 'ss-split-hero', settings: { layout: 'overlay' } }, 'h');
    expect(state.settings.layout).toBe('overlay');
    expect(state.settings.media_width).toBe(50);
    expect(state.blocks).toEqual([]);
  });

  it('follows block_order and drops unknown block types', () => {
    const faq = section('ss-faq');
    const state = templateState(
      faq.schema,
      {
        type: 'ss-faq',
        blocks: { b: { type: 'question' }, a: { type: 'question' }, x: { type: 'nope' } },
        block_order: ['a', 'x', 'b'],
      },
      'f',
    );
    expect(state.blocks.map((block) => block.id)).toEqual(['a', 'b']);
  });
});

describe('block limits', () => {
  it('blocks a second heading in the hero (limit 1)', () => {
    const hero = section('ss-split-hero');
    const state = presetState(hero.schema, 'ss-split-hero', 'h');
    const heading = blockAvailability(hero.schema, state.blocks).find((entry) => entry.type === 'heading');
    expect(heading?.allowed).toBe(false);
    const text = blockAvailability(hero.schema, state.blocks).find((entry) => entry.type === 'text');
    expect(text?.allowed).toBe(true);
  });

  it('blocks everything at max_blocks', () => {
    const compare = section('ss-before-after');
    const blocks = Array.from({ length: 3 }, (_, index) => ({ id: `c${index}`, type: 'comparison', settings: {} }));
    expect(blockAvailability(compare.schema, blocks).every((entry) => !entry.allowed)).toBe(true);
  });
});

describe('clampRange', () => {
  it('snaps to the step and clamps to the bounds', () => {
    const setting = { type: 'range', min: 0, max: 80, step: 5 };
    expect(clampRange(setting, 42)).toBe(40);
    expect(clampRange(setting, 43)).toBe(45);
    expect(clampRange(setting, 120)).toBe(80);
    expect(clampRange(setting, -3)).toBe(0);
  });
});

describe('the eight theme sections', () => {
  it('has all eight ss- sections', () => {
    expect(theme.sections.map((file) => file.handle).sort()).toEqual([
      'ss-before-after',
      'ss-comparison-table',
      'ss-countdown-bar',
      'ss-faq',
      'ss-marquee',
      'ss-shop-the-look',
      'ss-split-hero',
      'ss-testimonials',
    ]);
  });

  it.each(theme.sections.map((file) => [file.handle, file] as const))('%s has a valid, editor-friendly schema', (_handle, file) => {
    const { schema } = file;
    expect(schema.name.length).toBeLessThanOrEqual(25);
    expect(schema.presets?.length).toBeGreaterThan(0);
    expect(schema.tag).toBe('section');
    const all = [...(schema.settings ?? []), ...(schema.blocks ?? []).flatMap((block) => block.settings ?? [])];
    const ids = (schema.settings ?? []).filter(isInputSetting).map((setting) => setting.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const setting of all) {
      if (setting.type !== 'range') continue;
      const steps = ((setting.max ?? 0) - (setting.min ?? 0)) / (setting.step ?? 1);
      expect(steps, `${setting.id} steps`).toBeLessThanOrEqual(101);
      expect(clampRange(setting, Number(setting.default)), `${setting.id} default on a step`).toBe(setting.default);
    }
    for (const block of schema.blocks ?? []) expect(block.name).toBeTruthy();
  });
});

describe('dependencies', () => {
  it('follows nested render calls', () => {
    expect(resolveSnippets(section('ss-comparison-table').source, theme.snippets).sort()).toEqual([
      'ss-icon',
      'ss-scheme-vars',
      'ss-table-cell',
    ]);
  });

  it('lists the assets a section loads', () => {
    expect(section('ss-testimonials').assets.sort()).toEqual(['ss-base.css', 'ss-carousel.js']);
    expect(section('ss-faq').assets).toEqual(['ss-base.css']);
  });

  it('finds translation keys', () => {
    expect(translationKeys([`{{ 'a.b' | t }} {{ "c.d_html" | t: x: 1 }}`])).toEqual(['a.b', 'c.d_html']);
  });
});
