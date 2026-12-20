/**
 * How a section reaches the preview, as a line diagram. Two layouts of the same graph:
 * horizontal from 768px, vertical below. Static and complete without JavaScript; the
 * landing motion module draws the lines on scroll and snaps the nodes in.
 *
 * data-order sets the drawing sequence: nodes and the lines leading into them.
 */

type Node = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  sub: string;
  order: number;
  tone?: 'paper' | 'side';
  mono?: boolean;
};

type Edge = { d: string; arrow: string; order: number; label?: { x: number; y: number; text: string } };

const H_NODES: Node[] = [
  { id: 'theme', x: 0, y: 118, w: 196, h: 68, title: 'theme/*.liquid', sub: 'sections, snippets, layout', order: 0, mono: true },
  { id: 'parse', x: 276, y: 118, w: 196, h: 68, title: 'Schema parse', sub: 'at build time', order: 1 },
  { id: 'liquid', x: 552, y: 118, w: 196, h: 68, title: 'LiquidJS + shim', sub: 'on the server, then in the browser', order: 3 },
  { id: 'frame', x: 828, y: 118, w: 212, h: 68, title: 'Preview iframe', sub: 'inside layout/theme.liquid', order: 5, tone: 'paper' },
  { id: 'panel', x: 276, y: 240, w: 196, h: 58, title: 'Settings panel', sub: 'generated from the schema', order: 2, tone: 'side' },
  { id: 'catalog', x: 552, y: 0, w: 196, h: 58, title: 'mock.shop catalog', sub: 'fetched at build, JSON fallback', order: 2, tone: 'side' },
];

const H_EDGES: Edge[] = [
  { d: 'M196 152H268', arrow: 'M262 147l6 5-6 5', order: 1 },
  { d: 'M472 152H544', arrow: 'M538 147l6 5-6 5', order: 3 },
  { d: 'M374 186V232', arrow: 'M369 226l5 6 5-6', order: 2 },
  { d: 'M472 269H650V194', arrow: 'M645 200l5-6 5 6', order: 3, label: { x: 486, y: 288, text: 'every edit' } },
  { d: 'M650 58V110', arrow: 'M645 104l5 6 5-6', order: 3 },
  { d: 'M748 152H820', arrow: 'M814 147l6 5-6 5', order: 5 },
];

const V_NODES: Node[] = [
  { id: 'theme', x: 0, y: 0, w: 196, h: 60, title: 'theme/*.liquid', sub: 'sections, snippets, layout', order: 0, mono: true },
  { id: 'parse', x: 0, y: 104, w: 196, h: 60, title: 'Schema parse', sub: 'at build time', order: 1 },
  { id: 'panel', x: 212, y: 170, w: 128, h: 60, title: 'Settings', sub: 'from the schema', order: 2, tone: 'side' },
  { id: 'liquid', x: 0, y: 236, w: 196, h: 60, title: 'LiquidJS + shim', sub: 'server, then browser', order: 3 },
  { id: 'catalog', x: 212, y: 302, w: 128, h: 56, title: 'mock.shop', sub: 'sample catalog', order: 2, tone: 'side' },
  { id: 'frame', x: 0, y: 376, w: 196, h: 64, title: 'Preview iframe', sub: 'layout/theme.liquid', order: 5, tone: 'paper' },
];

const V_EDGES: Edge[] = [
  { d: 'M98 60V96', arrow: 'M93 90l5 6 5-6', order: 1 },
  { d: 'M196 134H276V162', arrow: 'M271 156l5 6 5-6', order: 2 },
  { d: 'M98 164V228', arrow: 'M93 222l5 6 5-6', order: 3 },
  { d: 'M276 230V266H204', arrow: 'M210 261l-6 5 6 5', order: 3, label: { x: 230, y: 284, text: 'every edit' } },
  { d: 'M212 330H160V304', arrow: 'M155 310l5-6 5 6', order: 3 },
  { d: 'M98 296V368', arrow: 'M93 362l5 6 5-6', order: 5 },
];

function NodeShape({ node, compact }: { node: Node; compact?: boolean }) {
  const paper = node.tone === 'paper';
  const side = node.tone === 'side';
  return (
    <g data-pipe-node data-order={node.order}>
      <rect
        x={node.x + 0.5}
        y={node.y + 0.5}
        width={node.w - 1}
        height={node.h - 1}
        rx={6}
        fill={paper ? 'var(--ss-paper)' : side ? 'var(--ss-panel)' : 'var(--ss-raised)'}
        stroke={paper ? 'var(--ss-paper)' : 'var(--ss-line-strong)'}
        strokeDasharray={side ? '3 3' : undefined}
      />
      <text
        x={node.x + 14}
        y={node.y + (compact ? 25 : 28)}
        fontSize={compact ? 13.5 : 15}
        fontWeight={600}
        fill={paper ? 'var(--ss-ink)' : 'var(--ss-text)'}
        className={node.mono ? 'pipeline__mono' : undefined}
      >
        {node.title}
      </text>
      <text x={node.x + 14} y={node.y + (compact ? 44 : 48)} fontSize={compact ? 11 : 12} fill={paper ? 'var(--ss-ink-muted)' : 'var(--ss-muted)'}>
        {node.sub}
      </text>
    </g>
  );
}

function EdgeShape({ edge }: { edge: Edge }) {
  return (
    <g>
      <path d={edge.d} fill="none" stroke="var(--ss-accent)" strokeWidth={1.25} data-pipe-path data-order={edge.order} />
      <path
        d={edge.arrow}
        fill="none"
        stroke="var(--ss-accent)"
        strokeWidth={1.25}
        strokeLinecap="round"
        strokeLinejoin="round"
        data-pipe-arrow
        data-order={edge.order}
      />
      {edge.label ? (
        <text x={edge.label.x} y={edge.label.y} fontSize={11} fill="var(--ss-faint)" data-pipe-arrow data-order={edge.order}>
          {edge.label.text}
        </text>
      ) : null}
    </g>
  );
}

const DESCRIPTION =
  'Diagram: the theme files are parsed at build time. The schema becomes the settings panel; LiquidJS with the Shopify shim renders the section, with sample products from the mock.shop catalog, into the preview iframe. Every edit in the settings panel re-renders through LiquidJS.';

export function PipelineDiagram() {
  return (
    <figure className="pipeline" data-pipeline>
      <svg viewBox="0 0 1040 300" className="hidden h-auto w-full md:block" role="img" aria-label={DESCRIPTION}>
        {H_EDGES.map((edge) => (
          <EdgeShape key={edge.d} edge={edge} />
        ))}
        {H_NODES.map((node) => (
          <NodeShape key={node.id} node={node} />
        ))}
      </svg>
      <svg viewBox="0 0 340 440" className="mx-auto h-auto w-full max-w-sm md:hidden" role="img" aria-label={DESCRIPTION}>
        {V_EDGES.map((edge) => (
          <EdgeShape key={edge.d} edge={edge} />
        ))}
        {V_NODES.map((node) => (
          <NodeShape key={node.id} node={node} compact />
        ))}
      </svg>
      <figcaption className="mt-4 text-xs text-faint">
        From section file to live preview. Dashed boxes run beside the main path.
      </figcaption>
    </figure>
  );
}
