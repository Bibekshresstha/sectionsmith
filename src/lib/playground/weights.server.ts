import { gzipSync } from 'node:zlib';
import { loadTheme, type SectionFile } from '../theme/load.server';

const gz = (text: string) => (text ? gzipSync(Buffer.from(text, 'utf8'), { level: 9 }).length : 0);

/** Storefront JavaScript a section adds, gzipped: its asset scripts plus its {% javascript %}. */
export function jsWeight(file: SectionFile): number {
  const assets = loadTheme().assets;
  const scripts = file.assets.filter((name) => name.endsWith('.js')).map((name) => assets[name] ?? '');
  return scripts.reduce((total, source) => total + gz(source), 0) + gz(file.javascript);
}

export function formatKb(bytes: number): string {
  if (bytes === 0) return '0 KB';
  return `${(bytes / 1024).toFixed(1)} KB`;
}
