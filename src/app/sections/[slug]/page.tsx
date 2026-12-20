import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Playground } from '@/components/playground/Playground';
import { getInitialRender, getPickerData, getPresetState, resolveSection, sectionFiles } from '@/lib/playground/server';
import { SECTIONS } from '@/lib/sections-meta';
import { GITHUB_URL } from '@/lib/site';

export function generateStaticParams() {
  return SECTIONS.map((section) => ({ slug: section.slug }));
}

export async function generateMetadata({ params }: PageProps<'/sections/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const resolved = resolveSection(slug);
  if (!resolved) return {};
  const { meta } = resolved;
  return {
    title: `${meta.title} section playground`,
    description: `${meta.summary} Edit its settings live and copy the Liquid for any Shopify Online Store 2.0 theme.`,
    alternates: { canonical: `/sections/${meta.slug}` },
    openGraph: { url: `/sections/${meta.slug}`, title: `${meta.title} · Sectionsmith` },
  };
}

/**
 * Opts out of the shared App Shell on purpose: the whole page depends on the slug, and a
 * streamed Suspense boundary would move the preview <iframe> in the DOM after it started
 * loading, which makes browsers reload it. Every slug is prerendered, so nothing blocks
 * on the server either way.
 */
export const instant = false;

export default async function SectionPage({ params }: PageProps<'/sections/[slug]'>) {
  return <SectionPlayground params={params} />;
}

async function SectionPlayground({ params }: { params: PageProps<'/sections/[slug]'>['params'] }) {
  const { slug } = await params;
  const resolved = resolveSection(slug);
  if (!resolved) notFound();
  const { meta, file } = resolved;
  const [{ state, visibility }, pickers] = await Promise.all([getInitialRender(file.handle), getPickerData()]);
  const files = sectionFiles(file);
  const locale = files.find((entry) => entry.path === 'locales/en.default.json');

  return (
    <Playground
      slug={meta.slug}
      handle={meta.handle}
      title={meta.title}
      summary={meta.summary}
      accessibility={meta.accessibility}
      schema={file.schema}
      initialState={state}
      presetState={getPresetState(file, state.id)}
      initialVisibility={visibility}
      pickers={pickers}
      files={files.map((entry) => entry.path)}
      localeJson={locale?.source.trim() ?? '{}'}
      sections={SECTIONS.map((section) => ({ slug: section.slug, title: section.title }))}
      githubUrl={GITHUB_URL}
    />
  );
}
