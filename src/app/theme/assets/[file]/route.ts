import { loadTheme } from '@/lib/theme/load.server';

const TYPES: Record<string, string> = {
  css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  svg: 'image/svg+xml',
  json: 'application/json; charset=utf-8',
};

export function generateStaticParams() {
  return Object.keys(loadTheme().assets).map((file) => ({ file }));
}

/** Serves theme/assets/* to the preview frame, the way Shopify's CDN serves asset_url. */
export async function GET(_request: Request, { params }: RouteContext<'/theme/assets/[file]'>) {
  const { file } = await params;
  const source = loadTheme().assets[file];
  if (source === undefined) return new Response('Not found', { status: 404 });
  const extension = file.split('.').pop() ?? '';
  return new Response(source, {
    headers: {
      'Content-Type': TYPES[extension] ?? 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, must-revalidate',
    },
  });
}
