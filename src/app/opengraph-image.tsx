import { ImageResponse } from 'next/og';

export const alt = 'Sectionsmith: eight accessible Shopify sections with a live playground';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const FILES = ['ss-split-hero', 'ss-shop-the-look', 'ss-before-after', 'ss-testimonials', 'ss-faq', 'ss-comparison-table', 'ss-marquee', 'ss-countdown-bar'];

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ display: 'flex', width: '100%', height: '100%', background: '#0e0f0c', color: '#eceae2', padding: 72 }}>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 30 }}>
            <div style={{ width: 34, height: 34, border: '3px solid #8dd18b', borderRadius: 7 }} />
            Sectionsmith
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <div style={{ fontSize: 64, lineHeight: 1.05, letterSpacing: -2, maxWidth: 620 }}>Accessible sections for any Shopify theme</div>
            <div style={{ fontSize: 26, color: '#aeb1a4', maxWidth: 600 }}>Open-source Online Store 2.0 sections with a live theme-editor playground.</div>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 14, width: 380, paddingLeft: 40, borderLeft: '2px solid #2b2f25', fontSize: 23, color: '#aeb1a4' }}>
          <div style={{ color: '#eceae2' }}>theme/sections/</div>
          {FILES.map((file) => (
            <div key={file} style={{ display: 'flex', paddingLeft: 24, color: '#8dd18b' }}>
              {file}.liquid
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
