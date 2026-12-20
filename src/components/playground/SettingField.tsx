'use client';

import { useId, useRef, useState, type ReactNode } from 'react';
import type { PickerData } from '@/lib/playground/server';
import { clampRange } from '@/lib/theme/schema';
import type { InputSetting, SettingSchema, SettingValue } from '@/lib/theme/types';
import { IconAlignCenter, IconAlignLeft, IconAlignRight, IconClose } from './icons';
import { MediaPicker, ProductPicker } from './Pickers';

type FieldProps = {
  setting: InputSetting;
  value: SettingValue;
  onChange: (value: SettingValue) => void;
  pickers: PickerData;
};

const inputClass =
  'w-full rounded-md border border-line-strong bg-sunken px-3 py-2 text-sm text-fg placeholder:text-faint hover:border-faint focus-visible:border-accent';

function Info({ id, text }: { id: string; text?: string }) {
  if (!text) return null;
  return (
    <p id={id} className="mt-1.5 text-xs text-muted">
      {text}
    </p>
  );
}

function FieldShell({ label, htmlFor, children, info, infoId }: { label: string; htmlFor?: string; children: ReactNode; info?: string; infoId: string }) {
  return (
    <div className="space-y-1.5">
      {htmlFor ? (
        <label htmlFor={htmlFor} className="block text-xs font-medium text-fg">
          {label}
        </label>
      ) : null}
      {children}
      <Info id={infoId} text={info} />
    </div>
  );
}

function RangeField({ setting, value, onChange }: FieldProps) {
  const id = useId();
  const infoId = `${id}-info`;
  const min = setting.min ?? 0;
  const max = setting.max ?? 100;
  const numeric = typeof value === 'number' ? value : Number(value ?? min);
  const fill = max > min ? ((numeric - min) / (max - min)) * 100 : 0;
  return (
    <FieldShell label={setting.label ?? setting.id} htmlFor={id} info={setting.info} infoId={infoId}>
      <div className="flex items-center gap-3">
        <input
          id={id}
          type="range"
          className="ss-range min-w-0 flex-1"
          style={{ ['--fill' as string]: `${fill}%` }}
          min={min}
          max={max}
          step={setting.step ?? 1}
          value={numeric}
          aria-describedby={setting.info ? infoId : undefined}
          aria-valuetext={`${numeric}${setting.unit ?? ''}`}
          data-setting={setting.id}
          onChange={(event) => onChange(clampRange(setting, Number(event.target.value)))}
        />
        <span className="flex w-20 items-center rounded-md border border-line-strong bg-sunken pr-2 focus-within:border-accent">
          <input
            type="number"
            className="w-full min-w-0 bg-transparent px-2 py-1.5 text-right text-sm tabular-nums text-fg focus-visible:outline-none"
            aria-label={`${setting.label ?? setting.id}, exact value`}
            min={min}
            max={max}
            step={setting.step ?? 1}
            value={numeric}
            onChange={(event) => {
              const next = Number(event.target.value);
              if (Number.isFinite(next)) onChange(clampRange(setting, next));
            }}
          />
          {setting.unit ? <span className="text-xs text-muted">{setting.unit}</span> : null}
        </span>
      </div>
    </FieldShell>
  );
}

function ColorField({ setting, value, onChange }: FieldProps) {
  const id = useId();
  const infoId = `${id}-info`;
  const hex = typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : '#000000';
  return (
    <FieldShell label={setting.label ?? setting.id} htmlFor={id} info={setting.info} infoId={infoId}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          className="size-9 shrink-0 cursor-pointer rounded-md border border-line-strong bg-sunken p-1"
          aria-label={`${setting.label ?? setting.id}, color picker`}
          value={hex}
          onChange={(event) => onChange(event.target.value.toUpperCase())}
        />
        <input
          id={id}
          className={`${inputClass} font-mono`}
          value={typeof value === 'string' ? value : ''}
          spellCheck={false}
          aria-describedby={setting.info ? infoId : undefined}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
    </FieldShell>
  );
}

function SchemeField({ setting, value, onChange, pickers }: FieldProps) {
  const id = useId();
  return (
    <fieldset className="space-y-2">
      <legend className="text-xs font-medium text-fg">{setting.label ?? 'Color scheme'}</legend>
      <div className="grid grid-cols-2 gap-2">
        {pickers.schemes.map((scheme) => {
          const checked = value === scheme.id;
          return (
            <label
              key={scheme.id}
              className={`flex cursor-pointer items-center gap-2.5 rounded-md border p-2 text-xs transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${
                checked ? 'border-accent bg-raised' : 'border-line-strong hover:border-faint'
              }`}
            >
              <input
                type="radio"
                name={id}
                value={scheme.id}
                checked={checked}
                onChange={() => onChange(scheme.id)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className="grid size-8 shrink-0 place-items-center rounded border border-white/10 text-[0.7rem] font-semibold"
                style={{ background: scheme.background, color: scheme.text }}
              >
                Aa
              </span>
              <span className="min-w-0">
                <span className="block text-fg">{scheme.name}</span>
                <span className="mt-1 flex gap-1" aria-hidden="true">
                  {[scheme.accent, scheme.button].map((swatch, index) => (
                    <span key={index} className="size-2.5 rounded-full border border-white/15" style={{ background: swatch }} />
                  ))}
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function AlignmentField({ setting, value, onChange }: FieldProps) {
  const id = useId();
  const options = [
    { value: 'left', label: 'Left', Icon: IconAlignLeft },
    { value: 'center', label: 'Center', Icon: IconAlignCenter },
    { value: 'right', label: 'Right', Icon: IconAlignRight },
  ];
  return (
    <fieldset>
      <legend className="mb-1.5 text-xs font-medium text-fg">{setting.label ?? 'Alignment'}</legend>
      <div className="inline-flex rounded-md border border-line-strong p-0.5">
        {options.map(({ value: option, label, Icon }) => (
          <label
            key={option}
            className={`grid size-9 cursor-pointer place-items-center rounded has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${
              value === option ? 'bg-raised text-accent' : 'text-muted hover:text-fg'
            }`}
          >
            <input type="radio" name={id} value={option} checked={value === option} onChange={() => onChange(option)} className="sr-only" />
            <Icon />
            <span className="sr-only">{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function ImageField({ setting, value, onChange, pickers }: FieldProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const current = pickers.images.find((image) => image.ref === value);
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-fg" id={`${id}-label`}>
        {setting.label ?? setting.id}
      </p>
      <div className="flex items-center gap-3 rounded-md border border-line-strong bg-sunken p-2">
        <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded bg-raised">
          {current ? (
            // eslint-disable-next-line @next/next/no-img-element -- Shopify CDN thumbnail, already sized
            <img src={current.thumb} alt="" width={56} height={56} className="size-full object-cover" loading="lazy" />
          ) : (
            <span className="text-2xs text-faint">None</span>
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs text-muted">{current ? current.alt : 'No image selected'}</p>
          <div className="mt-1.5 flex gap-2">
            <button
              ref={opener}
              type="button"
              className="rounded border border-line-strong px-2.5 py-1 text-xs font-medium text-fg hover:border-faint"
              aria-describedby={`${id}-label`}
              onClick={() => setOpen(true)}
            >
              {current ? 'Change' : 'Select'}
            </button>
            {current ? (
              <button type="button" className="rounded px-2 py-1 text-xs text-muted hover:text-fg" aria-describedby={`${id}-label`} onClick={() => onChange(null)}>
                Remove
              </button>
            ) : null}
          </div>
        </div>
      </div>
      <Info id={`${id}-info`} text={setting.info} />
      <MediaPicker
        open={open}
        title={setting.label ?? 'Image'}
        images={pickers.images}
        selected={typeof value === 'string' ? value : null}
        onClose={() => {
          setOpen(false);
          opener.current?.focus();
        }}
        onSelect={(ref) => {
          onChange(ref);
          setOpen(false);
          opener.current?.focus();
        }}
      />
    </div>
  );
}

function ProductField({ setting, value, onChange, pickers }: FieldProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const current = pickers.products.find((product) => product.handle === value);
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-fg" id={`${id}-label`}>
        {setting.label ?? 'Product'}
      </p>
      <div className="flex items-center gap-2 rounded-md border border-line-strong bg-sunken p-2">
        {current?.thumb ? (
          // eslint-disable-next-line @next/next/no-img-element -- Shopify CDN thumbnail, already sized
          <img src={current.thumb} alt="" width={32} height={40} className="h-10 w-8 shrink-0 rounded object-cover" loading="lazy" />
        ) : null}
        <span className="min-w-0 flex-1 truncate text-sm text-fg">{current ? current.title : <span className="text-muted">No product</span>}</span>
        <button
          ref={opener}
          type="button"
          className="rounded border border-line-strong px-2.5 py-1 text-xs font-medium text-fg hover:border-faint"
          aria-describedby={`${id}-label`}
          onClick={() => setOpen(true)}
        >
          {current ? 'Change' : 'Select'}
        </button>
        {current ? (
          <button
            type="button"
            className="grid size-7 place-items-center rounded text-muted hover:text-fg"
            aria-label={`Remove ${current.title}`}
            onClick={() => onChange(null)}
          >
            <IconClose />
          </button>
        ) : null}
      </div>
      <Info id={`${id}-info`} text={setting.info} />
      <ProductPicker
        open={open}
        products={pickers.products}
        selected={typeof value === 'string' ? value : null}
        onClose={() => {
          setOpen(false);
          opener.current?.focus();
        }}
        onSelect={(handle) => {
          onChange(handle);
          setOpen(false);
          opener.current?.focus();
        }}
      />
    </div>
  );
}

export function SettingField(props: FieldProps) {
  const { setting, value, onChange, pickers } = props;
  const id = useId();
  const infoId = `${id}-info`;
  const label = setting.label ?? setting.id;
  const describedBy = setting.info ? infoId : undefined;

  switch (setting.type) {
    case 'range':
      return <RangeField {...props} />;
    case 'color':
      return <ColorField {...props} />;
    case 'color_scheme':
      return <SchemeField {...props} />;
    case 'text_alignment':
      return <AlignmentField {...props} />;
    case 'image_picker':
      return <ImageField {...props} />;
    case 'product':
      return <ProductField {...props} />;
    case 'checkbox':
      return (
        <div>
          <label htmlFor={id} className="flex cursor-pointer items-start gap-3 text-sm text-fg">
            <input
              id={id}
              type="checkbox"
              className="mt-0.5 size-4 shrink-0 cursor-pointer accent-[var(--ss-accent)]"
              checked={value === true}
              aria-describedby={describedBy}
              data-setting={setting.id}
              onChange={(event) => onChange(event.target.checked)}
            />
            <span>{label}</span>
          </label>
          {setting.info ? (
            <p id={infoId} className="mt-1.5 pl-7 text-xs text-muted">
              {setting.info}
            </p>
          ) : null}
        </div>
      );
    case 'select':
    case 'video':
    case 'collection': {
      const options =
        setting.type === 'video'
          ? [{ value: '', label: 'No video' }, ...pickers.videos.map((video) => ({ value: video.ref, label: video.label }))]
          : setting.type === 'collection'
            ? [{ value: '', label: 'No collection' }, ...pickers.collections.map((collection) => ({ value: collection.handle, label: collection.title }))]
            : (setting.options ?? []);
      return (
        <FieldShell label={label} htmlFor={id} info={setting.info} infoId={infoId}>
          <select
            id={id}
            className={`${inputClass} cursor-pointer`}
            value={typeof value === 'string' ? value : ''}
            aria-describedby={describedBy}
            data-setting={setting.id}
            onChange={(event) => onChange(event.target.value === '' ? null : event.target.value)}
          >
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </FieldShell>
      );
    }
    case 'radio':
      return (
        <fieldset>
          <legend className="mb-1.5 text-xs font-medium text-fg">{label}</legend>
          <div className="space-y-1.5">
            {(setting.options ?? []).map((option) => (
              <label key={option.value} className="flex cursor-pointer items-center gap-2 text-sm text-fg">
                <input type="radio" name={id} value={option.value} checked={value === option.value} onChange={() => onChange(option.value)} className="accent-[var(--ss-accent)]" />
                {option.label}
              </label>
            ))}
          </div>
          <Info id={infoId} text={setting.info} />
        </fieldset>
      );
    case 'textarea':
    case 'richtext':
    case 'html':
    case 'liquid':
      return (
        <FieldShell label={setting.type === 'richtext' ? `${label} (HTML)` : label} htmlFor={id} info={setting.info} infoId={infoId}>
          <textarea
            id={id}
            className={`${inputClass} min-h-24 resize-y leading-relaxed ${setting.type === 'textarea' ? '' : 'font-mono text-xs'}`}
            value={typeof value === 'string' ? value : ''}
            spellCheck={setting.type === 'textarea'}
            aria-describedby={describedBy}
            data-setting={setting.id}
            onChange={(event) => onChange(event.target.value)}
          />
        </FieldShell>
      );
    default:
      return (
        <FieldShell label={setting.type === 'inline_richtext' ? `${label} (inline HTML)` : label} htmlFor={id} info={setting.info} infoId={infoId}>
          <input
            id={id}
            type={setting.type === 'number' ? 'number' : setting.type === 'url' ? 'text' : 'text'}
            inputMode={setting.type === 'url' ? 'url' : undefined}
            className={inputClass}
            value={value === null || value === undefined ? '' : String(value)}
            placeholder={setting.placeholder ?? (setting.type === 'url' ? '/collections/all or shopify://…' : undefined)}
            aria-describedby={describedBy}
            data-setting={setting.id}
            onChange={(event) =>
              onChange(setting.type === 'number' ? (event.target.value === '' ? null : Number(event.target.value)) : event.target.value)
            }
          />
        </FieldShell>
      );
  }
}

export function SidebarItem({ setting }: { setting: SettingSchema }) {
  if (setting.type === 'header') {
    return <h3 className="pt-3 text-2xs font-semibold tracking-wide text-faint">{setting.content}</h3>;
  }
  if (setting.type === 'paragraph') {
    return <p className="text-xs text-muted">{setting.content}</p>;
  }
  return null;
}
