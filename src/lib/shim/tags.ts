import type { Context, Emitter, Liquid, TagToken, Template, TopLevelToken } from 'liquidjs';

type TagThis = { liquid: Liquid; templates?: Template[] };

function isEndTag(token: TopLevelToken, name: string): boolean {
  return (token as Partial<TagToken>).name === `end${name}`;
}

/**
 * Tags whose body Shopify never renders inline: `schema` (editor metadata), `doc`
 * (LiquidDoc), and `stylesheet` / `javascript` (bundled into compiled assets). The
 * playground reads their contents at build time instead, so here they print nothing.
 */
function registerSilentBlock(engine: Liquid, name: string): void {
  engine.registerTag(name, {
    parse(this: TagThis, tagToken: TagToken, remainTokens: TopLevelToken[]) {
      while (remainTokens.length > 0) {
        const token = remainTokens.shift() as TopLevelToken;
        if (isEndTag(token, name)) return;
      }
      throw new Error(`{% ${name} %} at line ${tagToken.getPosition()[0]} was never closed`);
    },
    render() {
      return '';
    },
  });
}

export function registerShopifyTags(engine: Liquid): void {
  for (const name of ['schema', 'stylesheet', 'javascript', 'doc']) registerSilentBlock(engine, name);

  // {% style %} renders its Liquid and wraps it in <style data-shopify>, which the theme
  // editor watches so color and range changes repaint without a reload.
  engine.registerTag('style', {
    parse(this: TagThis, tagToken: TagToken, remainTokens: TopLevelToken[]) {
      this.templates = [];
      while (remainTokens.length > 0) {
        const token = remainTokens.shift() as TopLevelToken;
        if (isEndTag(token, 'style')) return;
        this.templates.push(this.liquid.parser.parseToken(token, remainTokens));
      }
      throw new Error(`{% style %} at line ${tagToken.getPosition()[0]} was never closed`);
    },
    *render(this: TagThis, context: Context, emitter: Emitter) {
      emitter.write('<style data-shopify>');
      yield this.liquid.renderer.renderTemplates(this.templates ?? [], context, emitter);
      emitter.write('</style>');
    },
  });
}
