import { describe, expect, it } from 'vitest';
import { buildFrameDocument } from '@/lib/playground/frame';
import { demoState, isoDate, withLiveDemoDate } from '@/lib/playground/state';
import { evaluateVisibility, renderLayout, visibilityKey } from '@/lib/render/render';
import { presetState } from '@/lib/theme/schema';
import type { SectionState } from '@/lib/theme/types';
import { count, data, engine, render, section, theme } from './helpers';

const faq = section('ss-faq');
const setSetting = (state: SectionState, id: string, value: string | number | boolean | null): SectionState => ({
  ...state,
  settings: { ...state.settings, [id]: value },
});

describe('settings to render', () => {
  it('re-renders a text setting', async () => {
    const state = setSetting(presetState(faq.schema, 'ss-faq', 'f'), 'heading', 'Delivery questions');
    expect(await render(faq, state)).toContain('>Delivery questions</h2>');
  });

  it('escapes text settings that the section escapes', async () => {
    const state = setSetting(presetState(faq.schema, 'ss-faq', 'f'), 'heading', '<img src=x onerror=alert(1)>');
    const html = await render(faq, state);
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;img src=x');
  });

  it('feeds a range setting into the section CSS', async () => {
    const marquee = section('ss-marquee');
    const state = setSetting(presetState(marquee.schema, 'ss-marquee', 'm'), 'seconds_per_loop', 60);
    expect(await render(marquee, state)).toContain('--ss-marquee-duration: 60s;');
  });

  it('resolves a colour scheme to its custom properties and class', async () => {
    const state = setSetting(presetState(faq.schema, 'ss-faq', 'f'), 'color_scheme', 'scheme-3');
    const html = await render(faq, state);
    expect(html).toContain('--ss-bg: #1F1D1A;');
    expect(html).toContain('color-scheme-3');
  });

  it('keeps block order and prints block.shopify_attributes', async () => {
    const state = presetState(faq.schema, 'ss-faq', 'f');
    const reversed = { ...state, blocks: [...state.blocks].reverse() };
    const html = await render(faq, reversed);
    expect(html.indexOf('Do you deliver outside the US?')).toBeLessThan(html.indexOf('How long does delivery take?'));
    expect(html).toContain('data-shopify-editor-block="{&quot;id&quot;:&quot;question-4&quot;,&quot;type&quot;:&quot;question&quot;}"');
  });

  it('adds and removes blocks', async () => {
    const state = presetState(faq.schema, 'ss-faq', 'f');
    const added = {
      ...state,
      blocks: [...state.blocks, { id: 'question-new', type: 'question', settings: { question: 'Is assembly included?', answer: '<p>Yes.</p>' } }],
    };
    expect(count(await render(faq, added), /class="ss-faq__item"/g)).toBe(5);
    const removed = { ...state, blocks: state.blocks.slice(1) };
    expect(count(await render(faq, removed), /class="ss-faq__item"/g)).toBe(3);
  });

  it('resolves product and image settings from the catalog', async () => {
    const look = section('ss-shop-the-look');
    const html = await render(look, demoState(look.schema, theme.template, 'ss-shop-the-look'));
    expect(html).toContain('Belgian Linen Sectional Sofa');
    expect(html).toContain('$4,295.00');
    expect(html).toContain('href="/products/belgian-linen-sectional-sofa"');
    expect(html).toContain('alt="Belgian Linen Sectional Sofa in a room setting"');
  });

  it('falls back to placeholders when media is blank', async () => {
    const hero = section('ss-split-hero');
    const html = await render(hero, presetState(hero.schema, 'ss-split-hero', 'h'));
    expect(html).toContain('data-placeholder="lifestyle-1"');
    expect(html).not.toContain('<img');
  });

  it('turns shopify:// links into storefront paths', async () => {
    const hero = section('ss-split-hero');
    const html = await render(hero, demoState(hero.schema, theme.template, 'ss-split-hero'));
    expect(html).toContain('href="/collections/quiet-living-spaces"');
  });

  it('renders the video branch with a pause button', async () => {
    const hero = section('ss-split-hero');
    const base = demoState(hero.schema, theme.template, 'ss-split-hero');
    const state = { ...base, settings: { ...base.settings, media_type: 'video', video: 'shopify://files/videos/living-room-loop.mp4' } };
    const html = await render(hero, state);
    expect(html).toContain('<ss-hero-video');
    expect(html).toContain('src="/samples/living-room-loop.mp4"');
    expect(html).toContain('aria-label="Play background video"');
    expect(html).not.toMatch(/<video[^>]*\sautoplay/);
  });
});

describe('visible_if', () => {
  const liquid = engine();
  const hero = section('ss-split-hero');
  const table = section('ss-comparison-table');

  it('hides the video picker until the media type is video', () => {
    const state = presetState(hero.schema, 'ss-split-hero', 'h');
    expect(evaluateVisibility(liquid, hero.schema, state)[visibilityKey('video')]).toBe(false);
    expect(evaluateVisibility(liquid, hero.schema, setSetting(state, 'media_type', 'video'))[visibilityKey('video')]).toBe(true);
  });

  it('compares numbers', () => {
    const state = presetState(hero.schema, 'ss-split-hero', 'h');
    expect(evaluateVisibility(liquid, hero.schema, state)[visibilityKey('overlay_color')]).toBe(false);
    expect(evaluateVisibility(liquid, hero.schema, setSetting(state, 'overlay_opacity', 30))[visibilityKey('overlay_color')]).toBe(true);
  });

  it('combines section and block settings with and', () => {
    const state = presetState(table.schema, 'ss-comparison-table', 't');
    const row = state.blocks[3];
    const visible = evaluateVisibility(liquid, table.schema, state);
    expect(visible[visibilityKey('us_text', row.id)]).toBe(true);
    expect(visible[visibilityKey('them_2_text', row.id)]).toBe(true);
    const twoColumns = evaluateVisibility(liquid, table.schema, setSetting(state, 'columns', '2'));
    expect(twoColumns[visibilityKey('them_2_text', row.id)]).toBe(false);
    expect(twoColumns[visibilityKey('them_2_label')]).toBe(false);
  });
});

describe('preview document', () => {
  it('renders layout/theme.liquid with fonts, scheme classes and the section', async () => {
    const liquid = engine();
    const html = await renderLayout(liquid, theme.layout, data, '<p id="content">x</p>');
    expect(html).toContain('<html class="no-js" lang="en">');
    expect(html).toContain('font-family: "Playfair Display"');
    expect(html).toContain('--font-body-family: "DM Sans", sans-serif;');
    expect(html).toMatch(/:root, \.color-scheme-1 \{/);
    expect(html).toContain('.color-scheme-4 {');
    expect(html).toContain('<p id="content">x</p>');
    expect(html).toContain('Skip to content');
  });

  it('injects the Shopify global, compiled CSS and JS, and the bridge', async () => {
    const liquid = engine();
    const sectionHtml = await render(faq, presetState(faq.schema, 'ss-faq', 'f'), liquid);
    const doc = await buildFrameDocument({ engine: liquid, layout: theme.layout, data, sectionHtml, stylesheet: faq.stylesheet, javascript: faq.javascript });
    expect(doc).toContain('window.Shopify.designMode = true');
    expect(doc).toContain('.ss-faq__item');
    expect(doc).toContain('shopify:block:select');
    expect(doc).toContain('<div id="ss-preview-root"><section id="shopify-section-f"');
    expect(doc).toContain('<script src="/preview-bridge.js" defer></script>');
  });
});

describe('countdown demo date', () => {
  it('moves the end date nine days ahead of now', () => {
    const countdown = section('ss-countdown-bar');
    const state = demoState(countdown.schema, theme.template, 'ss-countdown-bar');
    const now = new Date('2030-05-01T12:00:00Z');
    expect(withLiveDemoDate(state, now).settings.end_date).toBe('2030-05-10');
    expect(isoDate(now)).toBe('2030-05-01');
  });
});
