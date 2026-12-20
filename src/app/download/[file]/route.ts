import { buildZip } from '@/lib/playground/server';
import { loadTheme } from '@/lib/theme/load.server';

export function generateStaticParams() {
  return loadTheme().sections.map((section) => ({ file: `${section.handle}.zip` }));
}

/** sections/, snippets/, assets/ and the locale strings for one section, zipped. */
export async function GET(_request: Request, { params }: RouteContext<'/download/[file]'>) {
  const { file } = await params;
  const handle = file.replace(/\.zip$/, '');
  const section = loadTheme().sections.find((entry) => entry.handle === handle);
  if (!section || !file.endsWith('.zip')) return new Response('Not found', { status: 404 });
  const zip = buildZip(section);
  return new Response(new Blob([zip as BlobPart], { type: 'application/zip' }), {
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="${handle}.zip"`,
      'X-Robots-Tag': 'noindex',
    },
  });
}
