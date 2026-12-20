import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import {
  SHIM_FILTERS,
  SHIM_OBJECTS,
  SHIM_TAGS,
  type ShimEntry,
} from "@/lib/shim/manifest";
import { GITHUB_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "The Liquid shim: what the playground emulates",
  description:
    "Every Shopify-only tag, filter and object the Sectionsmith playground emulates with LiquidJS, and exactly where each one differs from real Shopify.",
  alternates: { canonical: "/shim" },
  openGraph: {
    url: "/shim",
    title: "The Liquid shim · Sectionsmith",
    description:
      "Every Shopify-only tag, filter and object the playground emulates with LiquidJS, and where each differs from Shopify.",
  },
};

function ShimTable({
  id,
  title,
  intro,
  entries,
}: {
  id: string;
  title: string;
  intro: string;
  entries: ShimEntry[];
}) {
  return (
    <section aria-labelledby={id} className="mt-16">
      <h2 id={id} className="text-xl font-semibold tracking-tight sm:text-2xl">
        {title}
      </h2>
      <p className="mt-2 max-w-2xl text-sm text-muted">{intro}</p>
      <div className="mt-6 divide-y divide-line border-y border-line">
        {entries.map((entry) => (
          <div
            key={entry.name}
            className="grid gap-2 py-5 md:grid-cols-[14rem_1fr] md:gap-8"
          >
            <h3 className="font-mono text-sm text-accent">{entry.name}</h3>
            <div className="space-y-2 text-sm">
              <p className="text-fg">{entry.does}</p>
              {entry.differs ? (
                <p className="text-muted">
                  <span className="font-semibold text-fg">
                    Differs from Shopify:{" "}
                  </span>
                  {entry.differs}
                </p>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function ShimPage() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="mx-auto max-w-5xl px-5 py-16 sm:px-8 lg:py-20">
        <h1 className="max-w-3xl text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          The Liquid shim: what the playground emulates
        </h1>
        <p className="mt-5 max-w-2xl text-muted">
          The playground renders the pack&apos;s real section files with{" "}
          <a
            href="https://liquidjs.com"
            className="text-fg underline decoration-line-strong underline-offset-4 hover:decoration-accent"
          >
            LiquidJS
          </a>
          . LiquidJS covers standard Liquid; Shopify adds tags, filters and
          objects that only exist on its servers. This page lists every one of
          those the shim provides, and where its output differs from a real
          store. The source is in{" "}
          <a
            href={`${GITHUB_URL}/tree/main/src/lib/shim`}
            className="font-mono text-sm text-fg underline decoration-line-strong underline-offset-4 hover:decoration-accent"
          >
            src/lib/shim
          </a>{" "}
          and every filter has unit tests.
        </p>
        <p className="mt-4 max-w-2xl text-sm text-muted">
          The shim exists for the demo. On a real store the same files run on
          Shopify, and they pass Theme Check with every check enabled.
        </p>

        <ShimTable
          id="tags"
          title="Tags"
          intro="Section-only tags, plus what LiquidJS already handles."
          entries={SHIM_TAGS}
        />
        <ShimTable
          id="filters"
          title="Filters"
          intro="Media, money and translation filters, written to match Shopify's output for the arguments the pack uses."
          entries={SHIM_FILTERS}
        />
        <ShimTable
          id="objects"
          title="Objects and editor behaviour"
          intro="The globals a section can read, and the theme-editor events the preview sends."
          entries={SHIM_OBJECTS}
        />

        <p className="mt-16 text-sm text-muted">
          Try it:{" "}
          <Link
            href="/sections/comparison-table"
            className="text-fg underline decoration-line-strong underline-offset-4 hover:decoration-accent"
          >
            the comparison table
          </Link>{" "}
          shows visible_if at work. Pick Text in a row and its text field
          appears.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
