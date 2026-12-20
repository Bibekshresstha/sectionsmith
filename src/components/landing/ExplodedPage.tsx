import { EXPLODE_STACK } from '@/assets/explode';
import { formatKb } from '@/lib/playground/weights.server';
import type { SectionMeta } from '@/lib/sections-meta';

type Slab = { meta: SectionMeta; file: string; weight: number };

/**
 * The demo store's home page as an exploded technical drawing: one slab per section,
 * in template order, each with a leader line to its file name and JavaScript size.
 *
 * Everything is placed with CSS custom properties (--e explode factor, --tilt), so the
 * drawing is complete without JavaScript and for reduced motion. The landing motion
 * module only tweens those numbers to assemble the page while the section is pinned.
 */
export function ExplodedPage({ slabs }: { slabs: Slab[] }) {
  const bySlug = new Map(slabs.map((slab) => [slab.meta.slug, slab]));
  const rows = EXPLODE_STACK.flatMap((entry) => {
    const slab = bySlug.get(entry.slug);
    return slab ? [{ ...entry, ...slab, ratio: entry.image.height / entry.image.width }] : [];
  });
  const total = rows.reduce((sum, row) => sum + row.ratio, 0);
  const placed = rows.map((row, index) => ({
    ...row,
    index,
    top: rows.slice(0, index).reduce((sum, previous) => sum + previous.ratio, 0),
  }));
  const totalJs = rows.reduce((sum, row) => sum + row.weight, 0);

  return (
    <section aria-labelledby="explode-title" className="explode border-t border-line" data-explode>
      <div className="explode__pin">
        <div className="explode__copy">
          <h2 id="explode-title" className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl" data-split>
            A storefront page is a stack of sections
          </h2>
          <p className="mt-3 max-w-md text-sm text-muted sm:mt-4 sm:text-base">
            This is the demo store&apos;s home page, taken apart. Each slab is one file from the pack. Scroll and the page
            assembles in template order.
          </p>
          <p className="explode__note mt-6 font-mono text-xs text-faint">
            templates/index.json: {rows.length} sections, {formatKb(totalJs)} of JavaScript between them
          </p>
        </div>

        <div
          className="explode__stage"
          role="img"
          aria-label={`Exploded view of the demo home page: ${rows.map((row) => row.meta.title).join(', ')}, stacked in that order.`}
        >
          <div
            className="explode__assembly"
            style={{ ['--R' as string]: total.toFixed(4) }}
            data-explode-assembly
          >
            {placed.map((slab) => (
              <div
                key={slab.slug}
                className="explode__slab"
                style={{
                  ['--i' as string]: slab.index,
                  ['--t' as string]: slab.top.toFixed(4),
                  ['--r' as string]: slab.ratio.toFixed(4),
                }}
                data-explode-slab
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- 640px capture, transformed in 3D; srcset gains nothing */}
                <img
                  className="explode__face"
                  src={slab.image.src}
                  width={slab.image.width}
                  height={slab.image.height}
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
              </div>
            ))}

            {/* Callouts are siblings of the slabs, not children: one preserve-3d level, so
                Safari keeps them upright instead of flattening them into the slab. */}
            {placed.map((slab) => (
              <span
                key={`callout-${slab.slug}`}
                className="explode__label"
                style={{
                  ['--i' as string]: slab.index,
                  ['--t' as string]: slab.top.toFixed(4),
                  ['--r' as string]: slab.ratio.toFixed(4),
                }}
                data-explode-label
              >
                <span className="explode__leader" data-explode-leader />
                <span className="explode__tag">
                  <span className="explode__file">
                    {slab.file.replace('sections/', '').replace('.liquid', '')}
                    <span className="explode__ext">.liquid</span>
                  </span>
                  <span className="explode__size">{slab.weight === 0 ? 'no JS' : `${formatKb(slab.weight)} JS`}</span>
                </span>
              </span>
            ))}

            <div className="explode__ruler" aria-hidden="true" data-explode-ruler>
              <span className="explode__ruler-line" data-explode-ruler-line />
              {placed.map((slab) => (
                <span key={`tick-${slab.slug}`} className="explode__tick" style={{ ['--t' as string]: slab.top.toFixed(4) }} />
              ))}
              <span className="explode__tick" style={{ ['--t' as string]: total.toFixed(4) }} />
              {placed.map((slab) => (
                <span
                  key={`label-${slab.slug}`}
                  className="explode__tick-label"
                  style={{ ['--m' as string]: (slab.top + slab.ratio / 2).toFixed(4) }}
                  data-explode-tick
                >
                  {slab.meta.title}
                </span>
              ))}
            </div>
            <div className="explode__width" aria-hidden="true" data-explode-width>
              <span className="explode__width-line" />
              <span className="explode__width-label">1280 px</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
