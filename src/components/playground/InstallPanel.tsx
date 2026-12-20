import { CopyButton } from "./CopyButton";
import { IconDownload } from "./icons";

type Props = {
  handle: string;
  sectionName: string;
  files: string[];
  localeJson: string;
};

function CommandBlock({ command, label }: { command: string; label: string }) {
  return (
    <div className="mt-3 flex flex-col gap-2 rounded-lg border border-line bg-code p-3 sm:flex-row sm:items-start">
      <pre className="ss-scroll min-w-0 flex-1 overflow-x-auto whitespace-pre font-mono text-xs leading-relaxed text-fg">
        {command}
      </pre>
      <CopyButton text={command} label={label} className="self-start" />
    </div>
  );
}

export function InstallPanel({
  handle,
  sectionName,
  files,
  localeJson,
}: Props) {
  const themeFiles = files.filter((file) => !file.startsWith("locales/"));
  // A section with no storefront strings (the FAQ's text all comes from settings) skips the merge step.
  const hasStrings = localeHasKeys(localeJson);
  const n = (step: number) => (hasStrings || step < 2 ? step : step - 1);
  const push = [
    "shopify theme push --theme <theme-id>",
    ...themeFiles.map((file) => `  --only ${file}`),
  ].join(" \\\n");
  return (
    <div className="ss-scroll min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-2xl px-5 py-8 sm:px-8">
        <h2 className="text-xl font-semibold tracking-tight">
          Install {sectionName}
        </h2>
        <p className="mt-2 text-sm text-muted">
          Works in any Online Store 2.0 theme. The section picks up your
          theme&apos;s fonts and color schemes.
        </p>

        <ol className="mt-8 space-y-9">
          <li>
            <h3 className="flex items-baseline gap-3 text-sm font-semibold">
              <span className="font-mono text-faint">1</span>Get the files
            </h3>
            <p className="mt-2 text-sm text-muted">
              Download the zip, or copy each file from the Code tab.
            </p>
            <a
              href={`/download/${handle}.zip`}
              download
              className="mt-3 inline-flex items-center gap-2 rounded-md bg-accent px-3.5 py-2 text-sm font-semibold text-on-accent hover:bg-accent-strong"
            >
              <IconDownload />
              Download {handle}.zip
            </a>
            <ul className="mt-4 space-y-1 font-mono text-xs text-muted">
              {themeFiles.map((file) => (
                <li key={file}>{file}</li>
              ))}
            </ul>
          </li>

          {hasStrings ? (
            <li>
              <h3 className="flex items-baseline gap-3 text-sm font-semibold">
                <span className="font-mono text-faint">2</span>Merge the
                storefront strings
              </h3>
              <p className="mt-2 text-sm text-muted">
                Add these keys to{" "}
                <code className="font-mono text-fg">
                  locales/en.default.json
                </code>
                . Keep everything already in that file: replacing it would wipe
                your theme&apos;s own translations.
              </p>
              <CommandBlock command={localeJson} label="Copy JSON" />
            </li>
          ) : null}

          <li>
            <h3 className="flex items-baseline gap-3 text-sm font-semibold">
              <span className="font-mono text-faint">{n(3)}</span>Upload
            </h3>
            <p className="mt-2 text-sm text-muted">
              In a local copy of your theme, push only the new files with
              Shopify CLI.
              {hasStrings
                ? " Push the merged locale file the same way once step 2 is done."
                : ""}{" "}
              Or paste each file into Edit code in the Shopify admin.
            </p>
            <CommandBlock command={push} label="Copy command" />
          </li>

          <li>
            <h3 className="flex items-baseline gap-3 text-sm font-semibold">
              <span className="font-mono text-faint">{n(4)}</span>Add it in the
              theme editor
            </h3>
            <p className="mt-2 text-sm text-muted">
              Open Customize, choose Add section, and pick &ldquo;{sectionName}
              &rdquo;. It arrives with the same preset you see when you choose
              Section preset in this playground.
            </p>
          </li>
        </ol>
      </div>
    </div>
  );
}

function localeHasKeys(json: string): boolean {
  try {
    const parsed = JSON.parse(json) as Record<string, unknown>;
    return Object.values(parsed).some(
      (value) =>
        value !== null &&
        typeof value === "object" &&
        Object.keys(value).length > 0,
    );
  } catch {
    return true;
  }
}
