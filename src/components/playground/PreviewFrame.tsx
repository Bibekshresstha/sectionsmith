'use client';

import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { IconDesktop, IconPhone, IconTablet } from './icons';

export type Device = 'phone' | 'tablet' | 'desktop';

const DEVICES: Record<Device, { width: number; height: number; label: string; Icon: typeof IconPhone }> = {
  phone: { width: 390, height: 844, label: 'Phone', Icon: IconPhone },
  tablet: { width: 768, height: 1024, label: 'Tablet', Icon: IconTablet },
  desktop: { width: 1280, height: 800, label: 'Desktop', Icon: IconDesktop },
};

type PreviewApi = {
  update: (html: string) => void;
  selectBlock: (id: string) => void;
  deselectBlock: () => void;
};

export type PreviewHandle = {
  update: (html: string) => void;
  select: (blockId: string | null) => void;
};

type Props = {
  src: string;
  title: string;
  device: Device;
  onDeviceChange: (device: Device) => void;
  status: string;
  onLinkClick: (href: string) => void;
};

export const PreviewFrame = forwardRef<PreviewHandle, Props>(function PreviewFrame(
  { src, title, device, onDeviceChange, status, onLinkClick },
  ref,
) {
  const frame = useRef<HTMLIFrameElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const ready = useRef(false);
  const pendingHtml = useRef<string | null>(null);
  const selection = useRef<string | null>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const ring = useRef<HTMLSpanElement>(null);

  /** 150 ms highlight on the frame edge after a re-render: feedback that the edit landed. */
  const pulse = () => {
    ring.current?.animate([{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 0 }], { duration: 150, easing: 'ease-out' });
  };

  const api = (): PreviewApi | null => {
    const win = frame.current?.contentWindow as (Window & { __ssPreview?: PreviewApi }) | null;
    return ready.current && win?.__ssPreview ? win.__ssPreview : null;
  };

  const applySelection = () => {
    const preview = api();
    if (!preview) return;
    if (selection.current) preview.selectBlock(selection.current);
    else preview.deselectBlock();
  };

  useImperativeHandle(ref, () => ({
    update(html: string) {
      const preview = api();
      if (preview) {
        preview.update(html);
        pulse();
      } else pendingHtml.current = html;
    },
    select(blockId: string | null) {
      selection.current = blockId;
      applySelection();
    },
  }));

  /** The bridge may finish before React hydrates, so check on mount, on load and on message. */
  const markReady = () => {
    const win = frame.current?.contentWindow as (Window & { __ssPreview?: PreviewApi }) | null;
    if (!win?.__ssPreview) return;
    ready.current = true;
    if (pendingHtml.current !== null) {
      win.__ssPreview.update(pendingHtml.current);
      pendingHtml.current = null;
    }
    applySelection();
  };

  useEffect(() => {
    markReady();
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      const data = event.data as { type?: string; href?: string };
      if (data.type === 'sectionsmith:ready') markReady();
      if (data.type === 'sectionsmith:link' && data.href) onLinkClick(data.href);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  });

  useLayoutEffect(() => {
    const element = stage.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setBox({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const compact = box.width > 0 && box.width < 600;
  const target = DEVICES[compact ? 'phone' : device];
  const padding = compact ? 0 : 32;
  const scale = compact
    ? 1
    : box.width > 0
      ? Math.min(1, (box.width - padding) / target.width, (box.height - padding) / target.height)
      : 1;
  const frameWidth = compact ? box.width : target.width;
  const frameHeight = compact ? box.height : target.height;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Fixed height and CSS-only hiding: nothing here may move the preview after hydration. */}
      <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-line px-4">
        <div role="group" aria-label="Preview width" className="hidden items-center gap-1 min-[600px]:flex">
          {(Object.keys(DEVICES) as Device[]).map((key) => {
            const { Icon, label, width } = DEVICES[key];
            const active = device === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                className={`flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs ${
                  active ? 'bg-raised text-fg' : 'text-muted hover:text-fg'
                }`}
                onClick={() => onDeviceChange(key)}
              >
                <Icon className={active ? 'text-accent' : ''} />
                {label}
                <span className="text-2xs tabular-nums text-faint">{width}</span>
              </button>
            );
          })}
        </div>
        <p className="ml-auto flex min-w-0 items-center gap-3 text-2xs tabular-nums text-faint">
          {!compact && scale < 1 ? <span>Zoom {Math.round(scale * 100)}%</span> : null}
          <span className="truncate">{status}</span>
        </p>
      </div>
      <div ref={stage} className={`relative min-h-0 flex-1 overflow-hidden bg-sunken ${compact ? '' : 'grid place-items-center'}`}>
        {/* Below 600px the frame simply fills the stage. The max-[599px] rules apply from the
            first paint, before the stage is measured, so the frame never resizes on phones. */}
        <div
          className={
            compact
              ? 'absolute inset-0'
              : 'relative overflow-hidden rounded-lg bg-paper shadow-[0_0_0_1px_rgb(255_255_255_/_0.08),0_24px_60px_-24px_rgb(0_0_0_/_0.8)] transition-[width,height] duration-[420ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none max-[599px]:absolute! max-[599px]:inset-0! max-[599px]:h-auto! max-[599px]:w-auto! max-[599px]:rounded-none'
          }
          style={compact ? undefined : { width: target.width * scale, height: target.height * scale }}
        >
          <iframe
            ref={frame}
            src={src}
            title={title}
            onLoad={markReady}
            // The frame is prerendered and paints on its own; let the editor chrome load first.
            {...{ fetchpriority: 'low' }}
            className="absolute left-0 top-0 origin-top-left border-0 bg-paper max-[599px]:h-full! max-[599px]:w-full! max-[599px]:transform-none!"
            style={{ width: frameWidth || '100%', height: frameHeight || '100%', transform: scale < 1 ? `scale(${scale})` : undefined }}
          />
          <span
            ref={ring}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 shadow-[inset_0_0_0_2px_var(--ss-accent)]"
          />
        </div>
      </div>
    </div>
  );
});
