"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { PickerData } from "@/lib/playground/server";
import type { Action, Target } from "@/lib/playground/reducer";
import { visibilityKey } from "@/lib/render/visibility-key";
import { blockAvailability, blockSchema } from "@/lib/theme/schema";
import {
  isInputSetting,
  type BlockState,
  type SectionSchema,
  type SectionState,
  type SettingSchema,
} from "@/lib/theme/types";
import {
  IconBlock,
  IconDown,
  IconPlus,
  IconSection,
  IconTrash,
  IconUp,
} from "./icons";
import { SettingField, SidebarItem } from "./SettingField";

type InspectorProps = {
  schema: SectionSchema;
  state: SectionState;
  selected: string;
  visibility: Record<string, boolean>;
  pickers: PickerData;
  dispatch: (action: Action) => void;
  onSelect: (id: string) => void;
  onAddBlock: (type: string) => void;
};

function plainText(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** The label the theme editor shows for a block: its first text-like setting. */
export function blockLabel(
  schema: SectionSchema,
  block: BlockState,
  pickers: PickerData,
): string {
  const definition = blockSchema(schema, block.type);
  for (const setting of definition?.settings ?? []) {
    if (!isInputSetting(setting)) continue;
    const value = block.settings[setting.id];
    if (setting.type === "product" && typeof value === "string") {
      const product = pickers.products.find((entry) => entry.handle === value);
      if (product) return product.title;
    }
    if (
      ["text", "inline_richtext", "textarea", "richtext"].includes(
        setting.type,
      ) &&
      typeof value === "string" &&
      plainText(value)
    ) {
      return plainText(value);
    }
  }
  return definition?.name ?? block.type;
}

function SettingsList({
  settings,
  values,
  visible,
  onChange,
  pickers,
}: {
  settings: SettingSchema[];
  values: Record<string, unknown>;
  visible: (setting: SettingSchema) => boolean;
  onChange: (id: string, value: SectionState["settings"][string]) => void;
  pickers: PickerData;
}) {
  return (
    <div className="space-y-5">
      {settings.map((setting, index) => {
        if (!isInputSetting(setting))
          return <SidebarItem key={`sidebar-${index}`} setting={setting} />;
        if (!visible(setting)) return null;
        return (
          <SettingField
            key={setting.id}
            setting={setting}
            value={
              (values[setting.id] ?? null) as SectionState["settings"][string]
            }
            onChange={(value) => onChange(setting.id, value)}
            pickers={pickers}
          />
        );
      })}
    </div>
  );
}

function AddBlockMenu({
  schema,
  state,
  onAdd,
}: {
  schema: SectionSchema;
  state: SectionState;
  onAdd: (type: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const button = useRef<HTMLButtonElement>(null);
  const firstItem = useRef<HTMLButtonElement>(null);
  const options = blockAvailability(schema, state.blocks);

  useEffect(() => {
    if (open) firstItem.current?.focus();
  }, [open]);

  if (options.length === 0) return null;
  const anyAllowed = options.some((option) => option.allowed);

  return (
    <div
      className="relative"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.stopPropagation();
          setOpen(false);
          button.current?.focus();
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node))
          setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-sm font-medium text-accent hover:bg-raised disabled:cursor-not-allowed disabled:text-faint"
        aria-expanded={open}
        aria-controls={menuId}
        disabled={!anyAllowed}
        onClick={() => {
          if (
            options.filter((option) => option.allowed).length === 1 &&
            options.length === 1
          ) {
            onAdd(options[0].type);
            return;
          }
          setOpen((value) => !value);
        }}
      >
        <IconPlus />
        {anyAllowed
          ? "Add block"
          : `Block limit reached (${schema.max_blocks})`}
      </button>
      {open ? (
        <ul
          id={menuId}
          className="absolute inset-x-0 top-full z-20 mt-1 rounded-md border border-line-strong bg-raised p-1 shadow-xl"
          // Safari doesn't focus a button on click: pressing an item would blur
          // the menu with nowhere to go, close it, and swallow the click.
          // Keeping focus where it is lets the click land.
          onMouseDown={(event) => event.preventDefault()}
        >
          {options.map((option, index) => (
            <li key={option.type}>
              <button
                ref={index === 0 ? firstItem : undefined}
                type="button"
                className="flex w-full items-center justify-between gap-3 rounded px-2.5 py-2 text-left text-sm text-fg hover:bg-panel disabled:cursor-not-allowed disabled:text-faint"
                disabled={!option.allowed}
                onClick={() => {
                  onAdd(option.type);
                  setOpen(false);
                }}
              >
                <span>{option.name}</span>
                {option.reason ? (
                  <span className="text-2xs text-faint">{option.reason}</span>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function Inspector({
  schema,
  state,
  selected,
  visibility,
  pickers,
  dispatch,
  onSelect,
  onAddBlock,
}: InspectorProps) {
  const selectedBlock = state.blocks.find((block) => block.id === selected);
  const target: Target = selectedBlock
    ? { kind: "block", id: selectedBlock.id }
    : { kind: "section" };
  const settings = selectedBlock
    ? (blockSchema(schema, selectedBlock.type)?.settings ?? [])
    : (schema.settings ?? []);
  const values = selectedBlock ? selectedBlock.settings : state.settings;
  const headingId = useId();

  const visible = (setting: SettingSchema) => {
    if (!setting.id || !setting.visible_if) return true;
    return visibility[visibilityKey(setting.id, selectedBlock?.id)] ?? true;
  };

  const hasBlocks = (schema.blocks ?? []).length > 0;

  // Block reorder animates with FLIP (first, last, invert, play) on the Web Animations API:
  // no animation library in the editor, and the move itself is never delayed.
  const listRef = useRef<HTMLUListElement>(null);
  const rects = useRef<Map<string, number> | null>(null);
  const captureRects = () => {
    const items =
      listRef.current?.querySelectorAll<HTMLElement>("[data-flip-id]") ?? [];
    rects.current = new Map(
      Array.from(items, (item) => [
        item.dataset.flipId ?? "",
        item.getBoundingClientRect().top,
      ]),
    );
  };
  const order = state.blocks.map((block) => block.id).join("|");
  useLayoutEffect(() => {
    const before = rects.current;
    rects.current = null;
    if (
      !before ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    for (const item of listRef.current?.querySelectorAll<HTMLElement>(
      "[data-flip-id]",
    ) ?? []) {
      const previous = before.get(item.dataset.flipId ?? "");
      if (previous === undefined) continue;
      const delta = previous - item.getBoundingClientRect().top;
      if (Math.abs(delta) < 1) continue;
      item.animate(
        [
          { transform: `translateY(${delta}px)` },
          { transform: "translateY(0)" },
        ],
        {
          duration: 280,
          easing: "cubic-bezier(0.16, 1, 0.3, 1)",
        },
      );
    }
  }, [order]);

  // On phones the settings sit below the block list: bring them into view on selection.
  const settingsRef = useRef<HTMLElement>(null);
  const firstSelection = useRef(true);
  useEffect(() => {
    if (firstSelection.current) {
      firstSelection.current = false;
      return;
    }
    if (!window.matchMedia("(max-width: 1023px)").matches) return;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    settingsRef.current?.scrollIntoView({
      block: "start",
      behavior: reduce ? "auto" : "smooth",
    });
  }, [selected]);

  return (
    <div className="flex flex-1 flex-col lg:min-h-0">
      <nav
        aria-label="Section and blocks"
        className="border-b border-line px-3 py-3"
      >
        <ul className="space-y-0.5" ref={listRef}>
          <li>
            <button
              type="button"
              className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm ${
                selected === "section"
                  ? "bg-raised text-fg"
                  : "text-muted hover:bg-raised/60 hover:text-fg"
              }`}
              aria-current={selected === "section" ? "true" : undefined}
              onClick={() => onSelect("section")}
            >
              <IconSection
                className={selected === "section" ? "text-accent" : ""}
              />
              <span className="font-medium">{schema.name}</span>
              <span className="ml-auto text-2xs text-faint">Section</span>
            </button>
          </li>
          {state.blocks.map((block, index) => {
            const name = blockSchema(schema, block.type)?.name ?? block.type;
            const label = blockLabel(schema, block, pickers);
            const isSelected = selected === block.id;
            return (
              <li
                key={block.id}
                className="group flex items-center gap-1 pl-4"
                data-flip-id={block.id}
              >
                <button
                  type="button"
                  className={`flex min-w-0 flex-1 items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm ${
                    isSelected
                      ? "bg-raised text-fg"
                      : "text-muted hover:bg-raised/60 hover:text-fg"
                  }`}
                  aria-current={isSelected ? "true" : undefined}
                  data-block-id={block.id}
                  onClick={() => onSelect(block.id)}
                >
                  <IconBlock
                    className={`shrink-0 ${isSelected ? "text-accent" : ""}`}
                  />
                  <span className="min-w-0 truncate">
                    <span className="sr-only">{name}: </span>
                    {label}
                  </span>
                </button>
                <div className="flex shrink-0 items-center">
                  <button
                    type="button"
                    className="grid size-8 place-items-center rounded text-faint hover:bg-raised hover:text-fg disabled:opacity-30"
                    aria-label={`Move ${label} up`}
                    disabled={index === 0}
                    onClick={() => {
                      captureRects();
                      dispatch({ type: "move-block", id: block.id, delta: -1 });
                    }}
                  >
                    <IconUp size={14} />
                  </button>
                  <button
                    type="button"
                    className="grid size-8 place-items-center rounded text-faint hover:bg-raised hover:text-fg disabled:opacity-30"
                    aria-label={`Move ${label} down`}
                    disabled={index === state.blocks.length - 1}
                    onClick={() => {
                      captureRects();
                      dispatch({ type: "move-block", id: block.id, delta: 1 });
                    }}
                  >
                    <IconDown size={14} />
                  </button>
                  <button
                    type="button"
                    className="grid size-8 place-items-center rounded text-faint hover:bg-raised hover:text-danger"
                    aria-label={`Remove ${label}`}
                    data-remove-block={block.id}
                    onClick={() => {
                      dispatch({ type: "remove-block", id: block.id });
                      if (isSelected) onSelect("section");
                    }}
                  >
                    <IconTrash size={14} />
                  </button>
                </div>
              </li>
            );
          })}
          {hasBlocks ? (
            <li className="pl-4">
              <AddBlockMenu schema={schema} state={state} onAdd={onAddBlock} />
            </li>
          ) : null}
        </ul>
      </nav>

      <section
        ref={settingsRef}
        aria-labelledby={headingId}
        className="ss-scroll scroll-mt-28 px-5 pb-10 pt-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto"
      >
        <h2 id={headingId} className="mb-4 text-sm font-semibold text-fg">
          {selectedBlock
            ? `${blockSchema(schema, selectedBlock.type)?.name ?? "Block"} settings`
            : "Section settings"}
        </h2>
        {settings.length === 0 ? (
          <p className="text-sm text-muted">This block has no settings.</p>
        ) : (
          <SettingsList
            settings={settings}
            values={values}
            visible={visible}
            pickers={pickers}
            onChange={(id, value) =>
              dispatch({ type: "set", target, id, value })
            }
          />
        )}
      </section>
    </div>
  );
}
