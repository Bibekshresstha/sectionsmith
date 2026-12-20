import { getRuntimeBundle, resolveSection } from '@/lib/playground/server';
import { SECTIONS } from '@/lib/sections-meta';

export function generateStaticParams() {
  return SECTIONS.map((section) => ({ slug: section.slug }));
}

/** Section source, snippets, locale and sample data for live re-rendering in the browser. */
export async function GET(_request: Request, { params }: RouteContext<'/runtime/[slug]'>) {
  const { slug } = await params;
  const resolved = resolveSection(slug);
  if (!resolved) return Response.json({ error: 'Not found' }, { status: 404 });
  return Response.json(await getRuntimeBundle(resolved.file), { headers: { 'X-Robots-Tag': 'noindex' } });
}
