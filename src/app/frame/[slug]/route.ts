import { getFrameDocument, resolveSection } from '@/lib/playground/server';
import { SECTIONS } from '@/lib/sections-meta';

export function generateStaticParams() {
  return SECTIONS.map((section) => ({ slug: section.slug }));
}

/** The preview iframe: the theme's own layout around one section, rendered at build time. */
export async function GET(_request: Request, { params }: RouteContext<'/frame/[slug]'>) {
  const { slug } = await params;
  const resolved = resolveSection(slug);
  if (!resolved) return new Response('Not found', { status: 404 });
  const html = await getFrameDocument(resolved.file.handle);
  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'X-Robots-Tag': 'noindex',
    },
  });
}
