import { getCodeFiles, resolveSection } from '@/lib/playground/server';
import { SECTIONS } from '@/lib/sections-meta';

export function generateStaticParams() {
  return SECTIONS.map((section) => ({ slug: section.slug }));
}

/** Highlighted source for the code tab, made with Shiki at build time and loaded on demand. */
export async function GET(_request: Request, { params }: RouteContext<'/code/[slug]'>) {
  const { slug } = await params;
  const resolved = resolveSection(slug);
  if (!resolved) return Response.json({ error: 'Not found' }, { status: 404 });
  return Response.json(await getCodeFiles(resolved.file.handle), { headers: { 'X-Robots-Tag': 'noindex' } });
}
