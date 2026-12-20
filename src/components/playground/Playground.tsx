"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useId,
  useReducer,
  useRef,
  useState,
} from "react";
import type { PickerData } from "@/lib/playground/server";
import {
  newBlock,
  sectionReducer,
  type Action,
} from "@/lib/playground/reducer";
import { loadRuntime } from "@/lib/playground/runtime-client";
import { withLiveDemoDate } from "@/lib/playground/state";
import type { SectionSchema, SectionState } from "@/lib/theme/types";
import { CodePanel } from "./CodePanel";
import { IconChevron, IconExternal } from "./icons";
import { Inspector } from "./Inspector";
import { InstallPanel } from "./InstallPanel";
import { PreviewFrame, type Device, type PreviewHandle } from "./PreviewFrame";

type View = "preview" | "settings" | "code" | "install";

export type PlaygroundProps = {
  slug: string;
  handle: string;
  title: string;
  summary: string;
  accessibility: string[];
  schema: SectionSchema;
  initialState: SectionState;
  presetState: SectionState;
  initialVisibility: Record<string, boolean>;
  pickers: PickerData;
  files: string[];
  localeJson: string;
  sections: Array<{ slug: string; title: string }>;
  githubUrl: string;
};

const TABS: Array<{ id: View; label: string; mobileOnly?: boolean }> = [
  { id: "preview", label: "Preview" },
  { id: "settings", label: "Settings", mobileOnly: true },
  { id: "code", label: "Code" },
  { id: "install", label: "Install" },
];

function SectionSwitcher({
  current,
  sections,
}: {
  current: string;
  sections: PlaygroundProps["sections"];
}) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const currentTitle =
    sections.find((section) => section.slug === current)?.title ?? "Sections";
  return (
    <div
      className="relative"
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(false);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node))
          setOpen(false);
      }}
    >
      <button
        type="button"
        className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm font-medium text-fg hover:bg-raised"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="sr-only">Section: </span>
        {currentTitle}
        <IconChevron className="text-muted" />
      </button>
      {open ? (
        <ul
          id={listId}
          className="absolute left-0 top-full z-30 mt-1 w-60 rounded-lg border border-line-strong bg-raised p-1 shadow-2xl"
        >
          {sections.map((section) => (
            <li key={section.slug}>
              <Link
                href={`/sections/${section.slug}`}
                className={`block rounded-md px-3 py-2 text-sm ${section.slug === current ? "text-accent" : "text-fg hover:bg-panel"}`}
                aria-current={section.slug === current ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                {section.title}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function Playground(props: PlaygroundProps) {
  const {
    slug,
    handle,
    title,
    schema,
    initialState,
    presetState,
    pickers,
    files,
    localeJson,
  } = props;
  const [state, rawDispatch] = useReducer(sectionReducer, initialState);
  const [selected, setSelected] = useState<string>("section");
  const [visibility, setVisibility] = useState(props.initialVisibility);
  const [view, setView] = useState<View>("preview");
  const [device, setDevice] = useState<Device>("desktop");
  const [status, setStatus] = useState("Rendered at build time");
  const [notice, setNotice] = useState<string | null>(null);
  const [source, setSource] = useState<"demo" | "preset">("demo");
  const [visitedCode, setVisitedCode] = useState(false);
  // Crossfade panels only after the first tab change, so the first paint never fades in.
  const [switched, setSwitched] = useState(false);
  const preview = useRef<PreviewHandle>(null);
  const renderVersion = useRef(0);
  // True while the frame still shows the HTML rendered at build time.
  const showingBuildRender = useRef(true);

  const warmUp = useCallback(() => {
    void loadRuntime(slug, schema);
  }, [slug, schema]);

  const dispatch = useCallback((action: Action) => {
    rawDispatch(action);
  }, []);

  // The countdown demo must always be running: move its end date relative to today.
  useEffect(() => {
    if (initialState.type !== "ss-countdown-bar") return;
    const live = withLiveDemoDate(initialState, new Date());
    if (live.settings.end_date !== initialState.settings.end_date)
      rawDispatch({ type: "replace", state: live });
  }, [initialState]);

  // Re-render in the browser after every change, with the same Liquid the build used.
  useEffect(() => {
    // The build already rendered the opening state into the frame. Only skip
    // while the frame still shows it: after "Section preset" and back to
    // "Demo content" the state is the opening state again but the frame isn't.
    if (state === initialState && showingBuildRender.current) return;
    showingBuildRender.current = false;
    const version = ++renderVersion.current;
    const started = performance.now();
    loadRuntime(slug, schema)
      .then(async (runtime) => {
        const html = await runtime.render(state);
        if (version !== renderVersion.current) return;
        preview.current?.update(html);
        setVisibility(runtime.visibility(state));
        setStatus(
          `Re-rendered with LiquidJS in ${Math.max(1, Math.round(performance.now() - started))} ms`,
        );
      })
      .catch((error: Error) => {
        if (version !== renderVersion.current) return;
        setStatus(`Render failed: ${error.message}`);
      });
  }, [state, initialState, slug, schema]);

  useEffect(() => {
    preview.current?.select(selected === "section" ? null : selected);
  }, [selected, state]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const addBlock = (type: string) => {
    const block = newBlock(schema, type, state.blocks);
    dispatch({ type: "add-block", block });
    setSelected(block.id);
  };

  const startFrom = (next: "demo" | "preset") => {
    setSource(next);
    setSelected("section");
    const base = next === "demo" ? initialState : presetState;
    rawDispatch({ type: "replace", state: withLiveDemoDate(base, new Date()) });
  };

  const showInspector = view === "settings";
  const mainView = view === "settings" ? "preview" : view;

  return (
    // Phones: the page itself scrolls (no nested scroll areas); header and tabs stay put.
    // Desktop: a fixed editor window with the settings column scrolling on its own.
    <div className="flex min-h-dvh flex-col lg:h-dvh lg:overflow-hidden">
      <header className="sticky top-0 z-30 flex h-12 shrink-0 items-center gap-2 border-b border-line bg-canvas px-3 sm:px-4 lg:static">
        <Link
          href="/"
          className="mr-1 flex items-center gap-2 rounded-md px-1.5 py-1 text-sm font-semibold tracking-tight"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 18 18"
            aria-hidden="true"
            focusable="false"
          >
            <rect
              x="1"
              y="1"
              width="16"
              height="16"
              rx="3"
              fill="none"
              stroke="var(--ss-accent)"
              strokeWidth="1.5"
            />
            <path
              d="M5 6.5h8M5 9h5M5 11.5h6.5"
              stroke="var(--ss-text)"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
          <span className="hidden sm:inline">Sectionsmith</span>
          <span className="sr-only sm:hidden">Sectionsmith home</span>
        </Link>
        <span className="text-line-strong" aria-hidden="true">
          /
        </span>
        <h1 className="sr-only">{title} section playground</h1>
        <SectionSwitcher current={slug} sections={props.sections} />
        <nav
          aria-label="Project"
          className="ml-auto flex items-center gap-1 text-sm"
        >
          <Link
            href="/shim"
            className="hidden rounded-md px-2.5 py-1.5 text-muted hover:bg-raised hover:text-fg md:block"
          >
            How the shim works
          </Link>
          <a
            href={props.githubUrl}
            className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-muted hover:bg-raised hover:text-fg"
            rel="noopener"
          >
            GitHub
            <IconExternal size={12} />
          </a>
        </nav>
      </header>

      {/* Grid: on phones the tab bar spans the top and the editor and preview share one cell;
          on desktop the editor fills the left column and the tab bar sits over the preview. */}
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] lg:grid-cols-[340px_minmax(0,1fr)] xl:grid-cols-[368px_minmax(0,1fr)]">
        <aside
          id="panel-settings"
          aria-label="Theme editor"
          className={`${showInspector ? "flex" : "hidden"} ${switched ? "ss-panel lg:animate-none" : ""} col-start-1 row-start-2 flex-col border-line bg-panel lg:row-span-2 lg:row-start-1 lg:flex lg:min-h-0 lg:border-r`}
          onPointerEnter={warmUp}
          onFocusCapture={warmUp}
          onTouchStart={warmUp}
        >
          <div className="border-b border-line px-5 py-4">
            <h2 className="text-base font-semibold tracking-tight">{title}</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              {props.summary}
            </p>
            <div
              role="group"
              aria-label="Start from"
              className="mt-3 inline-flex rounded-md border border-line-strong p-0.5 text-xs"
            >
              {(["demo", "preset"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={source === option}
                  className={`rounded px-2.5 py-1 ${source === option ? "bg-raised text-fg" : "text-muted hover:text-fg"}`}
                  onClick={() => startFrom(option)}
                >
                  {option === "demo" ? "Demo content" : "Section preset"}
                </button>
              ))}
            </div>
          </div>
          <Inspector
            schema={schema}
            state={state}
            selected={selected}
            visibility={visibility}
            pickers={pickers}
            dispatch={dispatch}
            onSelect={setSelected}
            onAddBlock={addBlock}
          />
          <p className="border-t border-line px-5 py-3 text-2xs leading-relaxed text-faint">
            Portfolio demo. Products and photos come from Shopify&apos;s public
            mock.shop catalog. Edits stay in this tab.
          </p>
        </aside>

        <div
          role="tablist"
          aria-label="Playground views"
          className="sticky top-12 z-20 col-start-1 row-start-1 flex h-[45px] shrink-0 items-center gap-1 overflow-x-auto border-b border-line bg-canvas px-3 lg:static lg:col-start-2"
          onKeyDown={(event) => {
            const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
            if (!keys.includes(event.key)) return;
            const tabs = Array.from(
              event.currentTarget.querySelectorAll<HTMLButtonElement>(
                '[role="tab"]',
              ),
            ).filter((tab) => tab.offsetParent !== null);
            const index = tabs.indexOf(
              document.activeElement as HTMLButtonElement,
            );
            const next =
              event.key === "Home"
                ? 0
                : event.key === "End"
                  ? tabs.length - 1
                  : (index +
                      (event.key === "ArrowRight" ? 1 : -1) +
                      tabs.length) %
                    tabs.length;
            event.preventDefault();
            tabs[next]?.focus();
            tabs[next]?.click();
          }}
        >
          {TABS.map((tab) => {
            const active = view === tab.id;
            return (
              <span
                key={tab.id}
                className={tab.mobileOnly ? "lg:hidden" : undefined}
              >
                <button
                  type="button"
                  role="tab"
                  id={`tab-${tab.id}`}
                  aria-selected={active}
                  aria-controls={`panel-${tab.id}`}
                  tabIndex={active ? 0 : -1}
                  className={`relative px-3 py-3 text-sm ${active ? "text-fg" : "text-muted hover:text-fg"}`}
                  onClick={() => {
                    if (tab.id === "settings") warmUp();
                    if (tab.id === "code") setVisitedCode(true);
                    if (tab.id !== view) setSwitched(true);
                    setView(tab.id);
                  }}
                >
                  {tab.label}
                  {active ? (
                    <span
                      className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-accent"
                      aria-hidden="true"
                    />
                  ) : null}
                </button>
              </span>
            );
          })}
        </div>

        <main
          className={`${showInspector ? "hidden lg:flex" : "flex"} col-start-1 row-start-2 h-[calc(100dvh-93px)] min-h-0 min-w-0 flex-col lg:col-start-2 lg:h-auto`}
          id="main"
        >
          <div
            role="tabpanel"
            id="panel-preview"
            aria-labelledby="tab-preview"
            className={`${mainView === "preview" ? "flex" : "hidden"} ${switched ? "ss-panel" : ""} min-h-0 flex-1 flex-col`}
          >
            <PreviewFrame
              ref={preview}
              src={`/frame/${slug}`}
              title={`Live preview of the ${title} section`}
              device={device}
              onDeviceChange={setDevice}
              status={status}
              onLinkClick={(href) =>
                setNotice(`Links stay inactive in the preview (${href}).`)
              }
            />
          </div>
          <div
            role="tabpanel"
            id="panel-code"
            aria-labelledby="tab-code"
            className={`${mainView === "code" ? "flex" : "hidden"} ${switched ? "ss-panel" : ""} min-h-0 flex-1 flex-col`}
          >
            {visitedCode ? <CodePanel slug={slug} handle={handle} /> : null}
          </div>
          <div
            role="tabpanel"
            id="panel-install"
            aria-labelledby="tab-install"
            className={`${mainView === "install" ? "flex" : "hidden"} ${switched ? "ss-panel" : ""} min-h-0 flex-1 flex-col`}
          >
            <InstallPanel
              handle={handle}
              sectionName={schema.name}
              files={files}
              localeJson={localeJson}
            />
          </div>
        </main>
      </div>

      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4"
      >
        {notice ? (
          <p className="rounded-md border border-line-strong bg-raised px-4 py-2.5 text-sm text-fg shadow-2xl">
            {notice}
          </p>
        ) : null}
      </div>
    </div>
  );
}
