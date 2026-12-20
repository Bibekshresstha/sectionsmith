import { ImageResponse } from "next/og";
import { SECTIONS, sectionBySlug } from "@/lib/sections-meta";

export const alt =
  "A Sectionsmith section playground for Shopify Online Store 2.0";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return SECTIONS.map((section) => ({ slug: section.slug }));
}

/** One share card per section, in the same style as the site's main card. */
export default async function SectionOpengraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const section = sectionBySlug(slug);
  const title = section?.title ?? "Section playground";
  const summary =
    section?.summary ??
    "An open-source Online Store 2.0 section with a live theme-editor playground.";
  const file = `theme/sections/${section?.handle ?? "ss-section"}.liquid`;
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: "100%",
        height: "100%",
        background: "#0e0f0c",
        color: "#eceae2",
        padding: 72,
      }}
    >
      <div
        style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 30 }}
      >
        <div
          style={{
            width: 34,
            height: 34,
            border: "3px solid #8dd18b",
            borderRadius: 7,
          }}
        />
        Sectionsmith
        <div style={{ color: "#6f7466" }}>/ playground</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ fontSize: 84, lineHeight: 1, letterSpacing: -3 }}>
          {title}
        </div>
        <div
          style={{
            fontSize: 30,
            color: "#aeb1a4",
            maxWidth: 900,
            lineHeight: 1.3,
          }}
        >
          {summary}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontSize: 24,
          color: "#aeb1a4",
          borderTop: "2px solid #2b2f25",
          paddingTop: 28,
        }}
      >
        <div style={{ color: "#8dd18b" }}>{file}</div>
        <div>Edit the settings live · copy the Liquid</div>
      </div>
    </div>,
    size,
  );
}
