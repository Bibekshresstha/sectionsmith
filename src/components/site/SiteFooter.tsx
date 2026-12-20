import { AUTHOR_URL, GITHUB_URL } from '@/lib/site';

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-10 text-sm text-muted sm:px-8 md:flex-row md:items-center md:justify-between">
        <p>
          Sectionsmith is an open-source portfolio project by{' '}
          <a href={AUTHOR_URL} className="text-fg underline decoration-line-strong underline-offset-4 hover:decoration-accent">
            Bibek Shrestha
          </a>
          .{' '}
          <a href={GITHUB_URL} className="text-fg underline decoration-line-strong underline-offset-4 hover:decoration-accent">
            Source on GitHub
          </a>
          , MIT licensed.
        </p>
        <p className="text-faint">Sample products and photos come from Shopify&apos;s public mock.shop catalog.</p>
      </div>
    </footer>
  );
}
