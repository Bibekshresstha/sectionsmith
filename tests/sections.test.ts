import { describe, expect, it } from 'vitest';
import { demoState, withLiveDemoDate } from '@/lib/playground/state';
import { presetState } from '@/lib/theme/schema';
import { translationKeys } from '@/lib/theme/deps';
import { count, render, section, theme } from './helpers';

const lookup = (key: string) =>
  key.split('.').reduce<unknown>((node, part) => (node && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined), theme.locale);

describe.each(theme.sections.map((file) => [file.handle, file] as const))('%s', (handle, file) => {
  it('renders its preset without errors or missing translations', async () => {
    const html = await render(file, presetState(file.schema, handle, `preset-${handle}`));
    expect(html).toMatch(new RegExp(`^<section id="shopify-section-preset-${handle}" class="shopify-section ${file.schema.class}"`));
    expect(html).not.toMatch(/translation missing|Liquid error|\[object Object\]/);
  });

  it('renders the demo content from templates/index.json', async () => {
    const html = await render(file, withLiveDemoDate(demoState(file.schema, theme.template, handle), new Date()));
    expect(html).not.toMatch(/translation missing|Liquid error|\[object Object\]/);
    expect(html.length).toBeGreaterThan(400);
  });

  it('only uses translation keys that exist in en.default.json', () => {
    const sources = [file.source, ...file.snippets.map((name) => theme.snippets[name])];
    for (const key of translationKeys(sources)) expect(lookup(key), key).toBeTypeOf('string');
  });

  it('gives every image width, height and alt', async () => {
    const html = await render(file, withLiveDemoDate(demoState(file.schema, theme.template, handle), new Date()));
    for (const img of html.match(/<img\b[^>]*>/g) ?? []) {
      if (img.includes('ss-hero__video') || /<video/.test(img)) continue;
      expect(img, img.slice(0, 80)).toMatch(/\salt="/);
      expect(img, img.slice(0, 80)).toMatch(/\swidth="\d+"/);
      expect(img, img.slice(0, 80)).toMatch(/\sheight="\d+"/);
    }
  });
});

describe('section specifics', () => {
  it('FAQ outputs valid FAQPage JSON-LD and skips unanswered questions', async () => {
    const faq = section('ss-faq');
    const state = presetState(faq.schema, 'ss-faq', 'f');
    state.blocks[2] = { ...state.blocks[2], settings: { ...state.blocks[2].settings, answer: '' } };
    const html = await render(faq, state);
    const json = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)?.[1] ?? '{}');
    expect(json['@type']).toBe('FAQPage');
    expect(json.mainEntity).toHaveLength(3);
    expect(json.mainEntity[0].name).toBe('How long does delivery take?');
    expect(json.mainEntity[0].acceptedAnswer.text).toContain('2 to 3 weeks');
  });

  it('FAQ can switch structured data off', async () => {
    const faq = section('ss-faq');
    const state = presetState(faq.schema, 'ss-faq', 'f');
    const html = await render(faq, { ...state, settings: { ...state.settings, output_schema: false } });
    expect(html).not.toContain('application/ld+json');
  });

  it('FAQ uses a shared details name only when one-at-a-time is on', async () => {
    const faq = section('ss-faq');
    const state = presetState(faq.schema, 'ss-faq', 'f');
    expect(count(await render(faq, state), /name="ss-faq-f"/g)).toBe(4);
    expect(await render(faq, { ...state, settings: { ...state.settings, one_at_a_time: false } })).not.toContain('name="ss-faq-f"');
  });

  it('comparison table uses real table headers', async () => {
    const table = section('ss-comparison-table');
    const html = await render(table, demoState(table.schema, theme.template, 'ss-comparison-table'));
    expect(count(html, /<th scope="col"/g)).toBe(3);
    expect(count(html, /<th scope="row">/g)).toBe(5);
    expect(html).toContain('<span class="ss-visually-hidden">Yes</span>');
    expect(html).toContain('>Haven &amp; Hearth</th>');
    expect(html).toMatch(/role="region"\s+tabindex="0"/);
  });

  it('before/after uses a labelled range input with readable value text', async () => {
    const compare = section('ss-before-after');
    const html = await render(compare, demoState(compare.schema, theme.template, 'ss-before-after'));
    expect(html).toMatch(/<input\s+class="ss-compare__range"\s+id="SsCompare-comparison-1"\s+type="range"/);
    expect(html).toContain('<label class="ss-visually-hidden" for="SsCompare-comparison-1">Compare Closed and Open</label>');
    expect(html).toContain('aria-valuetext="55% Closed, 45% Open"');
  });

  it('testimonials follow the carousel pattern', async () => {
    const testimonials = section('ss-testimonials');
    const html = await render(testimonials, demoState(testimonials.schema, theme.template, 'ss-testimonials'));
    expect(html).toContain('aria-roledescription="carousel"');
    expect(html).toContain('aria-label="2 of 4"');
    expect(html).toContain('aria-label="Rated 4 out of 5"');
    expect(html).toContain('aria-controls="SsTestimonialsTrack-template--sectionsmith__testimonials"');
  });

  it('marquee hides its loop copy from assistive tech and the editor', async () => {
    const marquee = section('ss-marquee');
    const html = await render(marquee, demoState(marquee.schema, theme.template, 'ss-marquee'));
    expect(count(html, /<ul class="ss-marquee__group" aria-hidden="true" inert>/g)).toBe(1);
    expect(count(html, /data-shopify-editor-block=/g)).toBe(5);
  });

  it('countdown bar hides after its end date, with an editor notice', async () => {
    const countdown = section('ss-countdown-bar');
    const state = demoState(countdown.schema, theme.template, 'ss-countdown-bar');
    const ended = await render(countdown, { ...state, settings: { ...state.settings, end_date: '2020-01-31' } });
    expect(ended).not.toContain('<ss-countdown');
    expect(ended).toContain('This bar ended on January 31, 2020 and is hidden from visitors.');
    const live = await render(countdown, withLiveDemoDate(state, new Date()));
    expect(live).toContain('<ss-countdown');
    expect(live).toContain('role="timer"');
  });
});
