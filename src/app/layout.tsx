import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site';
import './globals.css';

const ui = localFont({
  src: '../fonts/inter-tight-latin-wght-normal.woff2',
  variable: '--font-ui',
  weight: '100 900',
  display: 'swap',
  fallback: ['ui-sans-serif', 'system-ui', 'sans-serif'],
});

const code = localFont({
  src: '../fonts/jetbrains-mono-latin-wght-normal.woff2',
  variable: '--font-code',
  weight: '100 800',
  display: 'swap',
  preload: false,
  fallback: ['ui-monospace', 'Menlo', 'monospace'],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME}: accessible Shopify sections with a live playground`,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: 'Bibek Shrestha', url: 'https://sthbibek.com.np' }],
  creator: 'Bibek Shrestha',
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    url: SITE_URL,
    title: `${SITE_NAME}: accessible Shopify sections with a live playground`,
    description: SITE_DESCRIPTION,
  },
  twitter: { card: 'summary_large_image' },
  alternates: { canonical: '/' },
};

export const viewport: Viewport = {
  themeColor: '#0e0f0c',
  colorScheme: 'dark',
};

/**
 * Runs before first paint. Adds html.js-motion only when the visitor allows motion and
 * isn't saving data, so every "before animation" state in CSS is opt-in and the page is
 * complete without JavaScript.
 */
const MOTION_FLAG = `(function(){try{var d=document.documentElement,r=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches,s=navigator.connection&&navigator.connection.saveData;if(!r&&!s)d.classList.add('js-motion')}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    // suppressHydrationWarning: the flag script above adds a class to <html> before React hydrates.
    <html lang="en" className={`${ui.variable} ${code.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: MOTION_FLAG }} />
      </head>
      <body className="min-h-dvh bg-canvas text-fg antialiased">
        <a
          href="#main"
          className="sr-only rounded-md bg-accent px-4 py-2 text-sm font-semibold text-canvas focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
