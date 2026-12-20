'use client';

import { useEffect, useState } from 'react';
import type { CodeFile } from '@/lib/playground/server';
import { CopyButton } from './CopyButton';
import { IconDownload } from './icons';

type Props = { slug: string; handle: string };

function download(path: string, source: string) {
  const blob = new Blob([source], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = path.split('/').pop() ?? 'file.txt';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function CodePanel({ slug, handle }: Props) {
  const [files, setFiles] = useState<CodeFile[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetch(`/code/${slug}`)
      .then((response) => {
        if (!response.ok) throw new Error(`The code could not be loaded (${response.status}). Reload the page to try again.`);
        return response.json() as Promise<CodeFile[]>;
      })
      .then((data) => {
        if (!cancelled) setFiles(data);
      })
      .catch((reason: Error) => {
        if (!cancelled) setError(reason.message);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (error) return <p className="p-6 text-sm text-danger">{error}</p>;
  if (!files) return <p className="p-6 text-sm text-muted">Loading the section files…</p>;

  const file = files[active];
  const lines = file.source.split('\n').length;

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
      <div className="shrink-0 border-b border-line lg:w-64 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-2 px-4 pb-2 pt-4">
          <h2 className="text-xs font-semibold text-fg">{files.length} files</h2>
          <a
            href={`/download/${handle}.zip`}
            download
            className="inline-flex items-center gap-1.5 rounded-md bg-accent px-2.5 py-1.5 text-xs font-semibold text-on-accent hover:bg-accent-strong"
          >
            <IconDownload />
            Download .zip
          </a>
        </div>
        <ul className="ss-scroll flex gap-1 overflow-x-auto px-2 pb-3 lg:block lg:space-y-0.5 lg:overflow-visible">
          {files.map((entry, index) => (
            <li key={entry.path} className="shrink-0">
              <button
                type="button"
                className={`w-full rounded-md px-2.5 py-1.5 text-left font-mono text-xs ${
                  index === active ? 'bg-raised text-fg' : 'text-muted hover:bg-raised/60 hover:text-fg'
                }`}
                aria-current={index === active ? 'true' : undefined}
                onClick={() => setActive(index)}
              >
                {entry.path}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-2.5">
          <p className="min-w-0 truncate font-mono text-xs text-fg">
            {file.path} <span className="text-faint">({lines} lines)</span>
          </p>
          <div className="flex gap-2">
            <CopyButton text={file.source} label="Copy" />
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-md border border-line-strong px-2.5 py-1.5 text-xs font-medium text-fg hover:border-faint"
              onClick={() => download(file.path, file.source)}
            >
              <IconDownload />
              Download file
            </button>
          </div>
        </div>
        {file.note ? <p className="border-b border-line bg-raised px-4 py-2 text-xs text-muted">{file.note}</p> : null}
        <div
          className="code-block ss-scroll min-h-0 flex-1 overflow-auto bg-code"
          tabIndex={0}
          role="region"
          aria-label={`Source of ${file.path}`}
          // Shiki output, generated from the theme files at build time.
          dangerouslySetInnerHTML={{ __html: file.html }}
        />
      </div>
    </div>
  );
}
