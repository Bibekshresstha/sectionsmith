import type { SectionSchema, SectionState } from '../theme/types';

export type Runtime = {
  render: (state: SectionState) => Promise<string>;
  visibility: (state: SectionState) => Record<string, boolean>;
};

const runtimes = new Map<string, Promise<Runtime>>();

/**
 * Loads LiquidJS, the shim and the section's runtime bundle on first use. Kept out of
 * the initial page JavaScript: the first paint of the preview is rendered at build time.
 */
export function loadRuntime(slug: string, schema: SectionSchema): Promise<Runtime> {
  let runtime = runtimes.get(slug);
  if (!runtime) {
    runtime = (async () => {
      const [{ createShopifyEngine }, { evaluateVisibility, renderSection }, bundle] = await Promise.all([
        import('../shim/engine'),
        import('../render/render'),
        fetch(`/runtime/${slug}`).then((response) => {
          if (!response.ok) throw new Error(`Could not load the renderer (${response.status})`);
          return response.json();
        }),
      ]);
      const engine = createShopifyEngine({
        snippets: bundle.snippets,
        locale: bundle.locale,
        moneyFormat: bundle.data.catalog.shop.money_format,
        moneyWithCurrencyFormat: bundle.data.catalog.shop.money_with_currency_format,
      });
      return {
        render: (state: SectionState) =>
          renderSection({ engine, source: bundle.source, schema, state, data: bundle.data }),
        visibility: (state: SectionState) => evaluateVisibility(engine, schema, state),
      };
    })();
    runtime.catch(() => runtimes.delete(slug));
    runtimes.set(slug, runtime);
  }
  return runtime;
}
