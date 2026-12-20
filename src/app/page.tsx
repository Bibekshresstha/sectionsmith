import { Fragment } from "react";
import Image from "next/image";
import Link from "next/link";
import { GALLERY } from "@/assets/gallery";
import { ExplodedPage } from "@/components/landing/ExplodedPage";
import { PipelineDiagram } from "@/components/landing/PipelineDiagram";
import { MotionBoot } from "@/components/motion/MotionBoot";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { formatKb, jsWeight } from "@/lib/playground/weights.server";
import { SECTIONS } from "@/lib/sections-meta";
import { GITHUB_URL, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";
import { loadTheme } from "@/lib/theme/load.server";
import "./landing.css";

const HEADLINE = "Accessible sections for any Shopify theme";

function Check() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      aria-hidden="true"
      focusable="false"
      className="shrink-0 text-accent"
    >
      <path
        d="m3.5 8.5 3 3 6-7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const FEATURES = [
  {
    title: "Schemas the theme editor is happy with",
    text: "Presets, block limits, enabled_on and disabled_on, and visible_if so a field only appears when it applies.",
  },
  {
    title: "Your theme’s fonts and color schemes",
    text: "Sections read Dawn-style and Horizon-style scheme settings, and inherit the body and heading fonts.",
  },
  {
    title: "JavaScript only where it earns its place",
    text: "Small custom elements with no libraries. The FAQ and comparison table need none on the storefront.",
  },
  {
    title: "Made for every visitor",
    text: "Native details and range inputs, real table headers, pause buttons on anything that moves, and reduced motion respected.",
  },
  {
    title: "Fast by default",
    text: "srcset and sizes on every image, width and height to stop layout shift, eager loading only on the first screen.",
  },
  {
    title: "Editor-aware",
    text: "Selecting a block in the theme editor opens that question, scrolls to that slide or opens that hotspot.",
  },
];

export default function Home() {
  const theme = loadTheme();
  const rows = SECTIONS.map((meta) => {
    const file = theme.sections.find(
      (section) => section.handle === meta.handle,
    );
    return { meta, file, weight: file ? jsWeight(file) : 0 };
  });
  const snippetCount = Object.keys(theme.snippets).length;
  const scriptCount = Object.keys(theme.assets).filter((name) =>
    name.endsWith(".js"),
  ).length;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareSourceCode",
    name: SITE_NAME,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    codeRepository: GITHUB_URL,
    programmingLanguage: ["Liquid", "TypeScript"],
    license: "https://opensource.org/licenses/MIT",
    author: {
      "@type": "Person",
      name: "Bibek Shrestha",
      url: "https://sthbibek.com.np",
    },
  };

  return (
    <>
      <SiteHeader />
      <main id="main">
        <section className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-12 px-5 pb-20 pt-14 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,32rem)] lg:items-center lg:gap-16 lg:pt-24">
          <div>
            <h1 className="hero-title max-w-[13ch] text-4xl font-semibold tracking-[-0.035em] text-balance sm:text-5xl">
              {/* The space sits between the inline-block words: inside one, it would
                  collapse at the end of its line and run the words together. */}
              {HEADLINE.split(" ").map((word, index, words) => (
                <Fragment key={index}>
                  <span
                    className="hero-word"
                    style={{ ["--d" as string]: index }}
                  >
                    <span>{word}</span>
                  </span>
                  {index < words.length - 1 ? " " : null}
                </Fragment>
              ))}
            </h1>
            <p className="mt-6 max-w-xl text-lg text-muted">
              Eight open-source Online Store 2.0 sections, with a playground
              that renders their real Liquid and lets you change every setting
              the way the theme editor does.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link
                href="/sections/split-hero"
                className="inline-flex min-h-12 items-center rounded-md bg-accent px-5 text-sm font-semibold text-on-accent hover:bg-accent-strong"
              >
                Open the playground
              </Link>
              <a
                href={GITHUB_URL}
                className="inline-flex min-h-12 items-center rounded-md border border-line-strong px-5 text-sm font-semibold text-fg hover:border-faint"
                rel="noopener"
              >
                Read the source on GitHub
              </a>
            </div>
          </div>

          <div className="rounded-xl border border-line bg-panel">
            <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-3">
              <p className="font-mono text-sm text-fg">theme/</p>
              <p className="text-xs text-muted">JavaScript added, gzipped</p>
            </div>
            <nav
              aria-label="Sections in the pack"
              className="px-2 py-3 font-mono text-sm"
            >
              <p className="px-3 py-1 text-muted">sections/</p>
              <ul>
                {rows.map(({ meta, file, weight }) => (
                  <li key={meta.slug}>
                    <Link
                      href={`/sections/${meta.slug}`}
                      className="group grid grid-cols-[1fr_auto] items-baseline gap-4 rounded-md py-1.5 pl-7 pr-3 hover:bg-raised"
                    >
                      <span className="min-w-0 truncate text-fg group-hover:text-accent">
                        {file?.path.replace("sections/", "") ??
                          `${meta.handle}.liquid`}
                        <span className="ml-3 hidden font-sans text-xs text-faint sm:inline">
                          {meta.title}
                        </span>
                      </span>
                      <span
                        className={`text-xs tabular-nums ${weight === 0 ? "text-accent" : "text-muted"}`}
                      >
                        {weight === 0 ? "none" : formatKb(weight)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-1 grid grid-cols-[1fr_auto] gap-4 px-3 py-1 text-muted">
                <span>snippets/</span>
                <span className="font-sans text-xs text-faint">
                  {snippetCount} files, LiquidDoc
                </span>
              </p>
              <p className="grid grid-cols-[1fr_auto] gap-4 px-3 py-1 text-muted">
                <span>assets/</span>
                <span className="font-sans text-xs text-faint">
                  ss-base.css, {scriptCount} custom elements
                </span>
              </p>
              <p className="px-3 py-1 text-muted">
                layout/ config/ locales/ templates/
              </p>
            </nav>
            <p className="flex items-center gap-2 border-t border-line px-5 py-3 text-xs text-muted">
              <Check />
              Theme Check with every check enabled: no offenses
            </p>
          </div>
        </section>

        <ExplodedPage
          slabs={rows.flatMap(({ meta, file, weight }) =>
            file ? [{ meta, file: file.path, weight }] : [],
          )}
        />

        <section
          aria-labelledby="gallery-heading"
          className="border-t border-line"
        >
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
            <div className="max-w-2xl">
              <h2
                id="gallery-heading"
                data-split
                className="text-2xl font-semibold tracking-tight sm:text-3xl"
              >
                The sections
              </h2>
              <p className="mt-3 text-muted">
                Shown with the demo store&apos;s content and the pack&apos;s
                default theme. Open any of them to change settings, add or
                reorder blocks, and copy the files.
              </p>
            </div>
            <ul className="gallery-grid mt-12 grid gap-x-8 gap-y-14 md:grid-cols-2">
              {rows.map(({ meta, weight }) => (
                <li
                  key={meta.slug}
                  className="gallery-card group relative"
                  data-gallery-card
                >
                  <div className="gallery-frame gallery-clip on-paper rounded-lg bg-paper ring-1 ring-white/10">
                    <Image
                      src={GALLERY[meta.slug as keyof typeof GALLERY]}
                      alt={`${meta.title} section rendered with the demo store content`}
                      sizes="(min-width: 1152px) 544px, (min-width: 768px) 50vw, 100vw"
                      className="aspect-[16/10] h-auto w-full object-cover object-top"
                      placeholder="blur"
                    />
                  </div>
                  <div className="mt-5 flex items-baseline justify-between gap-4">
                    <h3 className="text-lg font-semibold tracking-tight">
                      <Link
                        href={`/sections/${meta.slug}`}
                        className="after:absolute after:inset-0 after:content-['']"
                      >
                        {meta.title}
                      </Link>
                    </h3>
                    <span className="font-mono text-xs text-faint">
                      {weight === 0
                        ? "No storefront JS"
                        : `${formatKb(weight)} JS`}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm text-muted">{meta.summary}</p>
                  <p className="mt-3 flex gap-2 text-sm text-fg">
                    <span className="mt-1">
                      <Check />
                    </span>
                    {meta.accessibility[0]}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section
          aria-labelledby="features-heading"
          className="border-t border-line bg-panel"
        >
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
            <h2
              id="features-heading"
              data-split
              className="max-w-xl text-2xl font-semibold tracking-tight sm:text-3xl"
            >
              What every section ships with
            </h2>
            <dl className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature) => (
                <div key={feature.title} className="border-t border-line pt-5">
                  <dt className="font-semibold">{feature.title}</dt>
                  <dd className="mt-2 text-sm text-muted">{feature.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section aria-labelledby="how-heading" className="border-t border-line">
          <div className="mx-auto max-w-6xl px-5 pt-20 sm:px-8">
            <PipelineDiagram />
          </div>
          <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-12 px-5 pb-20 pt-14 sm:px-8 lg:grid-cols-2 lg:gap-16">
            <div>
              <h2
                id="how-heading"
                data-split
                className="text-2xl font-semibold tracking-tight sm:text-3xl"
              >
                How the playground renders Liquid
              </h2>
              <p className="mt-3 max-w-lg text-muted">
                Shopify themes can&apos;t run outside Shopify, so the playground
                brings a small, documented stand-in for the Shopify-only parts
                of Liquid.
              </p>
              <ol className="mt-10 space-y-8">
                <li className="grid grid-cols-[2rem_minmax(0,1fr)] gap-2">
                  <span className="font-mono text-sm text-accent">1</span>
                  <div>
                    <h3 className="font-semibold">
                      The theme files are the source
                    </h3>
                    <p className="mt-1.5 text-sm text-muted">
                      At build time the app reads{" "}
                      <code className="font-mono text-fg">theme/</code>, parses
                      each{" "}
                      <code className="font-mono text-fg">
                        {"{% schema %}"}
                      </code>{" "}
                      into a settings panel and works out the snippets and
                      assets each section needs. Nothing is copied.
                    </p>
                  </div>
                </li>
                <li className="grid grid-cols-[2rem_minmax(0,1fr)] gap-2">
                  <span className="font-mono text-sm text-accent">2</span>
                  <div>
                    <h3 className="font-semibold">
                      LiquidJS renders the first frame on the server
                    </h3>
                    <p className="mt-1.5 text-sm text-muted">
                      The section is rendered inside the theme&apos;s own{" "}
                      <code className="font-mono text-fg">
                        layout/theme.liquid
                      </code>
                      , so the preview appears with no JavaScript at all.
                    </p>
                  </div>
                </li>
                <li className="grid grid-cols-[2rem_minmax(0,1fr)] gap-2">
                  <span className="font-mono text-sm text-accent">3</span>
                  <div>
                    <h3 className="font-semibold">
                      The same engine re-renders in your browser
                    </h3>
                    <p className="mt-1.5 text-sm text-muted">
                      Change a setting and the section re-renders in a few
                      milliseconds, with the theme-editor events Shopify sends,
                      so the custom elements behave as they do in the real
                      editor.
                    </p>
                  </div>
                </li>
              </ol>
              <Link
                href="/shim"
                className="mt-10 inline-block text-sm font-semibold text-accent underline underline-offset-4 hover:text-accent-strong"
              >
                See what the shim emulates, and where it differs from Shopify
              </Link>
            </div>

            <div>
              <h2
                data-split
                className="text-2xl font-semibold tracking-tight sm:text-3xl"
              >
                Install a section
              </h2>
              <ol className="mt-10 space-y-8">
                <li className="grid grid-cols-[2rem_minmax(0,1fr)] gap-2">
                  <span className="font-mono text-sm text-accent">1</span>
                  <div>
                    <h3 className="font-semibold">Download its files</h3>
                    <p className="mt-1.5 text-sm text-muted">
                      Each playground has a zip with the section, the snippets
                      it renders, its assets and its storefront strings.
                    </p>
                  </div>
                </li>
                <li className="grid grid-cols-[2rem_minmax(0,1fr)] gap-2">
                  <span className="font-mono text-sm text-accent">2</span>
                  <div>
                    <h3 className="font-semibold">Merge the strings</h3>
                    <p className="mt-1.5 text-sm text-muted">
                      Add the{" "}
                      <code className="font-mono text-fg">sectionsmith</code>{" "}
                      keys to your{" "}
                      <code className="font-mono text-fg">
                        locales/en.default.json
                      </code>
                      .
                    </p>
                  </div>
                </li>
                <li className="grid grid-cols-[2rem_minmax(0,1fr)] gap-2">
                  <span className="font-mono text-sm text-accent">3</span>
                  <div>
                    <h3 className="font-semibold">Push only the new files</h3>
                    {/* Focusable so keyboard users can scroll it sideways on a phone. */}
                    <pre
                      tabIndex={0}
                      aria-label="Shopify CLI command to push the FAQ section's files"
                      className="ss-scroll mt-3 max-w-full overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-xs leading-relaxed text-fg"
                    >
                      {`shopify theme push --theme <id> \\
  --only sections/ss-faq.liquid \\
  --only snippets/ss-scheme-vars.liquid \\
  --only assets/ss-base.css`}
                    </pre>
                    <p className="mt-3 text-sm text-muted">
                      Then add it in the theme editor like any other section.
                    </p>
                  </div>
                </li>
              </ol>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
      <MotionBoot page="landing" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
    </>
  );
}
