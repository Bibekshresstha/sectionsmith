'use client';

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { formatMoney } from '@/lib/shim/money';
import { IconCheck, IconClose } from './icons';

type DialogProps = {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
};

/** Native modal <dialog>: focus is trapped, Escape closes, the page behind is inert. */
function PickerDialog({ open, title, onClose, children, footer }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className="ss-dialog m-auto max-h-[min(720px,90dvh)] w-[min(720px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-line-strong bg-panel p-0 text-fg shadow-2xl"
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[inherit] flex-col">
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-3.5">
          <h2 id={titleId} className="text-sm font-semibold">
            {title}
          </h2>
          <button type="button" className="grid size-8 place-items-center rounded-md text-muted hover:bg-raised hover:text-fg" onClick={onClose} aria-label="Close">
            <IconClose />
          </button>
        </div>
        <div className="ss-scroll min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
        {footer ? <div className="border-t border-line px-5 py-3 text-xs text-muted">{footer}</div> : null}
      </div>
    </dialog>
  );
}

type ImageOption = { ref: string; thumb: string; alt: string };

export function MediaPicker({
  open,
  title,
  images,
  selected,
  onClose,
  onSelect,
}: {
  open: boolean;
  title: string;
  images: ImageOption[];
  selected: string | null;
  onClose: () => void;
  onSelect: (ref: string) => void;
}) {
  return (
    <PickerDialog
      open={open}
      title={`Choose: ${title}`}
      onClose={onClose}
      footer="Sample images from Shopify's mock.shop furniture catalog, named shopify://shop_images/<product>-<n>.png."
    >
      {open ? (
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5" aria-label="Sample images">
          {images.map((image) => {
            const isSelected = image.ref === selected;
            return (
              <li key={image.ref}>
                <button
                  type="button"
                  className={`group relative block aspect-[4/5] w-full overflow-hidden rounded-md border-2 bg-raised ${
                    isSelected ? 'border-accent' : 'border-transparent hover:border-line-strong'
                  }`}
                  aria-pressed={isSelected}
                  onClick={() => onSelect(image.ref)}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- Shopify CDN thumbnail, already sized */}
                  <img src={image.thumb} alt={image.alt} width={160} height={200} loading="lazy" className="size-full object-cover" />
                  {isSelected ? (
                    <span className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-accent text-on-accent">
                      <IconCheck size={14} />
                    </span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </PickerDialog>
  );
}

type ProductOption = { handle: string; title: string; thumb: string | null; price: number };

export function ProductPicker({
  open,
  products,
  selected,
  onClose,
  onSelect,
}: {
  open: boolean;
  products: ProductOption[];
  selected: string | null;
  onClose: () => void;
  onSelect: (handle: string) => void;
}) {
  const [query, setQuery] = useState('');
  const searchId = useId();
  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return needle ? products.filter((product) => product.title.toLowerCase().includes(needle)) : products;
  }, [products, query]);

  return (
    <PickerDialog open={open} title="Choose a product" onClose={onClose} footer="30 products from Shopify's mock.shop furniture catalog.">
      {open ? (
        <div className="space-y-4">
          <div>
            <label htmlFor={searchId} className="mb-1.5 block text-xs font-medium">
              Search products
            </label>
            <input
              id={searchId}
              type="search"
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="w-full rounded-md border border-line-strong bg-sunken px-3 py-2 text-sm placeholder:text-faint focus-visible:border-accent"
              placeholder="Oak, sofa, lamp…"
            />
          </div>
          <p className="text-xs text-muted" aria-live="polite">
            {results.length === 1 ? '1 product' : `${results.length} products`}
          </p>
          <ul className="divide-y divide-line">
            {results.map((product) => {
              const isSelected = product.handle === selected;
              return (
                <li key={product.handle}>
                  <button
                    type="button"
                    className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left hover:bg-raised"
                    aria-pressed={isSelected}
                    onClick={() => onSelect(product.handle)}
                  >
                    {product.thumb ? (
                      // eslint-disable-next-line @next/next/no-img-element -- Shopify CDN thumbnail, already sized
                      <img src={product.thumb} alt="" width={36} height={45} loading="lazy" className="h-11 w-9 shrink-0 rounded object-cover" />
                    ) : null}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm">{product.title}</span>
                      <span className="text-xs text-muted">{formatMoney(product.price)}</span>
                    </span>
                    {isSelected ? <IconCheck className="text-accent" /> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </PickerDialog>
  );
}
