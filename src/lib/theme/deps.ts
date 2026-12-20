/**
 * Finds the snippets and assets a Liquid file depends on, so the playground can show,
 * zip and render exactly the files a section needs.
 */

const RENDER = /{%-?\s*(?:render|include)\s+['"]([\w.-]+)['"]/g;
const LIQUID_RENDER = /^\s*(?:render|include)\s+['"]([\w.-]+)['"]/gm;
const ASSET = /['"]([\w.-]+\.(?:js|css|svg|png|jpg|webp|woff2))['"]\s*\|\s*asset_url/g;

export function directSnippets(source: string): string[] {
  const names = new Set<string>();
  for (const match of source.matchAll(RENDER)) names.add(match[1]);
  for (const match of source.matchAll(LIQUID_RENDER)) names.add(match[1]);
  return [...names];
}

export function directAssets(source: string): string[] {
  return [...new Set(Array.from(source.matchAll(ASSET), (match) => match[1]))];
}

/** All snippets reachable from a source, depth-first, without duplicates. */
export function resolveSnippets(source: string, snippets: Record<string, string>): string[] {
  const seen = new Set<string>();
  const visit = (text: string) => {
    for (const name of directSnippets(text)) {
      if (seen.has(name)) continue;
      seen.add(name);
      const child = snippets[name];
      if (child !== undefined) visit(child);
    }
  };
  visit(source);
  return [...seen];
}

/** Assets used by a section and the snippets it renders. */
export function resolveAssets(source: string, snippetNames: string[], snippets: Record<string, string>): string[] {
  const assets = new Set(directAssets(source));
  for (const name of snippetNames) {
    for (const asset of directAssets(snippets[name] ?? '')) assets.add(asset);
  }
  return [...assets];
}

/** Locale keys (dot paths) a set of files reads with the `t` filter. */
export function translationKeys(sources: string[]): string[] {
  const keys = new Set<string>();
  for (const source of sources) {
    for (const match of source.matchAll(/['"]([a-z0-9_]+(?:\.[a-z0-9_]+)+)['"]\s*\|\s*t\b/g)) keys.add(match[1]);
  }
  return [...keys].sort();
}
