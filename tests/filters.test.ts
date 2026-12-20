import { describe, expect, it } from 'vitest';
import { ImageDrop } from '@/lib/shim/drops';
import { formatMoney } from '@/lib/shim/money';
import { createShopifyEngine } from '@/lib/shim/engine';

const locale = {
  greeting: 'Hello {{ name }}!',
  nested: { label: 'Rated {{ rating }} out of {{ max }}' },
  banner_html: 'Free <b>shipping</b> for {{ name }}',
};
const liquid = createShopifyEngine({ snippets: {}, locale, moneyFormat: '${{amount}}', moneyWithCurrencyFormat: '${{amount}} USD' });
const render = (template: string, scope: Record<string, unknown> = {}) => liquid.parseAndRender(template, scope);

const portrait = new ImageDrop({
  src: 'https://cdn.shopify.com/files/chair.png?v=7',
  width: 768,
  height: 1344,
  alt: 'Oak chair',
});

describe('money', () => {
  it('formats cents with the shop format', async () => {
    expect(await render('{{ 129500 | money }}')).toBe('$1,295.00');
    expect(await render('{{ 24999 | money_with_currency }}')).toBe('$249.99 USD');
    expect(await render('{{ 4500 | money_without_trailing_zeros }}')).toBe('$45');
    expect(await render('{{ 4550 | money_without_trailing_zeros }}')).toBe('$45.50');
  });

  it('supports the other Shopify amount placeholders', () => {
    expect(formatMoney(123456789, '{{amount_no_decimals}} kr')).toBe('1,234,568 kr');
    expect(formatMoney(123456, '€{{amount_with_comma_separator}}')).toBe('€1.234,56');
    expect(formatMoney(123456, '{{amount_with_space_separator}} €')).toBe('1 234,56 €');
    expect(formatMoney(123456, "CHF {{amount_with_apostrophe_separator}}")).toBe("CHF 1'234.56");
  });
});

describe('image_url', () => {
  it('adds the width to the CDN URL, keeping existing query parameters', async () => {
    expect(await render('{{ img | image_url: width: 400 }}', { img: portrait })).toBe(
      'https://cdn.shopify.com/files/chair.png?v=7&width=400',
    );
  });

  it('uses ? when the URL has no query string, and passes crop only with both sides', async () => {
    const bare = new ImageDrop({ src: 'https://cdn.shopify.com/a.png', width: 1000, height: 1000, alt: '' });
    expect(await render("{{ img | image_url: width: 300, height: 200, crop: 'center' }}", { img: bare })).toBe(
      'https://cdn.shopify.com/a.png?width=300&height=200&crop=center',
    );
  });

  it('accepts a product and uses its featured image', async () => {
    const product = { title: 'Chair', featured_image: portrait };
    expect(await render('{{ product | image_url: width: 100 }}', { product })).toContain('chair.png?v=7&width=100');
  });

  it('returns an empty string for nil', async () => {
    expect(await render('{{ nothing | image_url: width: 100 }}')).toBe('');
  });
});

describe('image_tag', () => {
  it('builds width, height and a srcset capped at the real image width', async () => {
    const html = await render("{{ img | image_url: width: 2400 | image_tag: widths: '360, 720, 1200', sizes: '50vw' }}", { img: portrait });
    expect(html).toMatch(/^<img src="[^"]+width=2400" alt="Oak chair"/);
    expect(html).toContain('width="768"');
    expect(html).toContain('height="1344"');
    expect(html).toContain('360w');
    expect(html).toContain('720w');
    expect(html).not.toContain('1200w');
    expect(html).toContain('sizes="50vw"');
  });

  it('keeps the aspect ratio when the URL is narrower than the image', async () => {
    const html = await render('{{ img | image_url: width: 384 | image_tag }}', { img: portrait });
    expect(html).toContain('width="384"');
    expect(html).toContain('height="672"');
  });

  it('writes alt="" for decorative images and passes other attributes through', async () => {
    const html = await render("{{ img | image_url: width: 200 | image_tag: alt: '', loading: 'lazy', class: 'thumb', data_index: 2 }}", { img: portrait });
    expect(html).toContain('alt=""');
    expect(html).toContain('loading="lazy"');
    expect(html).toContain('class="thumb"');
    expect(html).toContain('data-index="2"');
  });

  it('drops srcset and dimensions when set to nil', async () => {
    const html = await render('{{ img | image_url: width: 200 | image_tag: srcset: nil, width: nil, height: nil }}', { img: portrait });
    expect(html).not.toContain('srcset');
    expect(html).not.toMatch(/\swidth="/);
    expect(html).not.toMatch(/\sheight="/);
  });

  it('escapes alt text', async () => {
    const quoted = new ImageDrop({ src: 'https://x/a.png', width: 10, height: 10, alt: 'A "quoted" <chair>' });
    expect(await render('{{ img | image_url: width: 10 | image_tag }}', { img: quoted })).toContain(
      'alt="A &quot;quoted&quot; &lt;chair&gt;"',
    );
  });
});

describe('t', () => {
  it('looks up and interpolates keys', async () => {
    expect(await render("{{ 'greeting' | t: name: 'Ada' }}")).toBe('Hello Ada!');
    expect(await render("{{ 'nested.label' | t: rating: 4, max: 5 }}")).toBe('Rated 4 out of 5');
  });

  it('escapes output unless the key ends in _html', async () => {
    expect(await render("{{ 'greeting' | t: name: '<b>Ada</b>' }}")).toBe('Hello &lt;b&gt;Ada&lt;/b&gt;!');
    expect(await render("{{ 'banner_html' | t: name: 'you' }}")).toBe('Free <b>shipping</b> for you');
  });

  it('says which key is missing, like Shopify', async () => {
    expect(await render("{{ 'nope.key' | t }}")).toBe('translation missing: en.nope.key');
  });
});

describe('other filters and tags', () => {
  it('json escapes characters that could close a script tag', async () => {
    expect(await render('{{ text | json }}', { text: '</script><b>&' })).toBe('"\\u003c/script\\u003e\\u003cb\\u003e\\u0026"');
  });

  it('placeholder_svg_tag adds the class', async () => {
    expect(await render("{{ 'lifestyle-1' | placeholder_svg_tag: 'ss-placeholder' }}")).toMatch(/^<svg class="ss-placeholder"/);
  });

  it('asset_url and stylesheet_tag point at the preview asset route', async () => {
    expect(await render("{{ 'ss-base.css' | asset_url | stylesheet_tag }}")).toBe(
      '<link href="/theme/assets/ss-base.css" rel="stylesheet" type="text/css" media="all">',
    );
  });

  it('schema, doc, stylesheet and javascript print nothing', async () => {
    const template = 'a{% schema %}{"name":"x","visible_if":"{{ section.settings.a == 1 }}"}{% endschema %}b{% doc %}@param {string} x{% enddoc %}c{% stylesheet %}.x{}{% endstylesheet %}{% javascript %}go(){% endjavascript %}d';
    expect(await render(template)).toBe('abcd');
  });

  it('style renders Liquid inside <style data-shopify>', async () => {
    expect(await render('{% style %}.x { width: {{ w }}px; }{% endstyle %}', { w: 4 })).toBe(
      '<style data-shopify>.x { width: 4px; }</style>',
    );
  });

  it('fails loudly on a filter the shim does not emulate', async () => {
    await expect(render("{{ 'x' | payment_type_svg_tag }}")).rejects.toThrow(/undefined filter/);
  });
});
