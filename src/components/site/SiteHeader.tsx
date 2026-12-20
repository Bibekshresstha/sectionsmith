import Link from 'next/link';
import { GITHUB_URL } from '@/lib/site';
import { LogoMark } from './Logo';

export function SiteHeader() {
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-5 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5 rounded-md text-sm font-semibold tracking-tight">
          <LogoMark />
          Sectionsmith
        </Link>
        <nav aria-label="Main" className="ml-auto flex items-center gap-1 text-sm">
          <Link href="/sections/split-hero" className="rounded-md px-3 py-1.5 text-muted hover:bg-raised hover:text-fg">
            Playground
          </Link>
          <Link href="/shim" className="hidden rounded-md px-3 py-1.5 text-muted hover:bg-raised hover:text-fg sm:block">
            Shim
          </Link>
          <a href={GITHUB_URL} className="rounded-md px-3 py-1.5 text-muted hover:bg-raised hover:text-fg" rel="noopener">
            GitHub
          </a>
        </nav>
      </div>
    </header>
  );
}
