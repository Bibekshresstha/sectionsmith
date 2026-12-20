import Link from 'next/link';
import { SiteFooter } from '@/components/site/SiteFooter';
import { SiteHeader } from '@/components/site/SiteHeader';

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="mx-auto max-w-3xl px-5 py-24 sm:px-8">
        <h1 className="text-3xl font-semibold tracking-tight">This page isn&apos;t in the pack</h1>
        <p className="mt-4 text-muted">The address may be mistyped, or the section was renamed.</p>
        <Link
          href="/"
          className="mt-8 inline-flex min-h-12 items-center rounded-md bg-accent px-5 text-sm font-semibold text-on-accent hover:bg-accent-strong"
        >
          See all eight sections
        </Link>
      </main>
      <SiteFooter />
    </>
  );
}
