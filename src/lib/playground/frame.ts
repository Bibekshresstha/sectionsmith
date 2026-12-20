import type { Liquid } from 'liquidjs';
import type { RenderData } from '../render/context';
import { renderLayout } from '../render/render';

/**
 * What Shopify's content_for_header gives a theme in the editor, reduced to what the
 * pack needs: the Shopify global with designMode, the compiled {% stylesheet %} CSS and
 * the compiled {% javascript %} (each file wrapped in its own try/catch, like Shopify).
 */
export function contentForHeader(stylesheet: string, javascript: string): string {
  const parts = [
    '<script>window.Shopify = window.Shopify || {}; window.Shopify.designMode = true; window.Shopify.shop = "sectionsmith.myshopify.com";</script>',
  ];
  if (stylesheet.trim()) parts.push(`<style data-compiled-stylesheets>${stylesheet}</style>`);
  if (javascript.trim()) {
    parts.push(`<script data-compiled-javascript>(function(){try{${javascript}}catch(error){console.error(error)}})();</script>`);
  }
  return parts.join('\n');
}

export type FrameInput = {
  engine: Liquid;
  layout: string;
  data: RenderData;
  sectionHtml: string;
  stylesheet: string;
  javascript: string;
  /** Other demo sections rendered after the edited one, inert, to give it a page around it. */
  contextAfterHtml?: string;
};

/** The full preview document: layout/theme.liquid around one section, plus the bridge. */
export async function buildFrameDocument({
  engine,
  layout,
  data,
  sectionHtml,
  stylesheet,
  javascript,
  contextAfterHtml = '',
}: FrameInput): Promise<string> {
  const context = contextAfterHtml ? `<div class="ss-preview-context" inert>${contextAfterHtml}</div>` : '';
  const content = `<div id="ss-preview-root">${sectionHtml}</div>${context}`;
  const html = await renderLayout(engine, layout, data, content, contentForHeader(stylesheet, javascript));
  return html.replace('</body>', '<script src="/preview-bridge.js" defer></script>\n</body>');
}
