/**
 * Builds the dev store's theme: the store's own Horizon (pulled from the store, never committed)
 * plus the Sectionsmith pack from theme/, installed the way the README tells a merchant to, with
 * the home page set to the playground's demo (theme/templates/index.json).
 *
 *   shopify theme pull --store <shop>.myshopify.com --theme <horizon id> --path store-theme/horizon
 *   npm run store:theme            # writes store-theme/build
 *   shopify theme push --store <shop>.myshopify.com --path store-theme/build --unpublished --theme "Horizon + Sectionsmith"
 *
 * What it changes in the Horizon copy, and why:
 * - adds sections/ss-*, snippets/ss-* and assets/ss-*, and merges the `sectionsmith` keys into
 *   locales/en.default.json (the README's install steps);
 * - adds a color scheme group with the playground's four schemes. Horizon 4 has no color schemes
 *   (it uses a color palette and per-section colors), and a `color_scheme` setting returns nothing
 *   in a theme without a scheme group, so the pack's scheme pickers would have no colors;
 * - sets Horizon's fonts, text color and button radius to the playground's (Playfair Display and
 *   DM Sans, #1C1B19, 4px), so Horizon's own header, product and cart pages match the sections;
 * - puts the countdown bar at the top of the header group, in place of Horizon's
 *   "Welcome to our store" announcement bar (kept, but disabled), and the other seven sections on
 *   the home page, with the playground's settings.
 */
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const pack = join(root, 'theme');
const from = join(root, process.argv[2] ?? 'store-theme/horizon');
const out = join(root, process.argv[3] ?? 'store-theme/build');

if (!existsSync(join(from, 'layout/theme.liquid'))) {
  console.error(`No theme at ${from}. Pull the store's Horizon first (see the top of this script).`);
  process.exit(2);
}

/** Shopify writes a comment above the JSON in generated files; keep it, parse what follows. */
function readJsonc(path) {
  const text = readFileSync(path, 'utf8');
  const match = /^\s*\/\*[\s\S]*?\*\/\s*/.exec(text);
  const header = match ? match[0] : '';
  return { header, data: JSON.parse(text.slice(header.length)) };
}
const writeJsonc = (path, { header, data }) => writeFileSync(path, `${header}${JSON.stringify(data, null, 2)}\n`);
function edit(path, change) {
  const file = readJsonc(join(out, path));
  change(file.data);
  writeJsonc(join(out, path), file);
}

rmSync(out, { recursive: true, force: true });
cpSync(from, out, { recursive: true });

// 1. The pack's files.
let copied = 0;
for (const dir of ['sections', 'snippets', 'assets']) {
  for (const file of readdirSync(join(pack, dir)).filter((name) => name.startsWith('ss-'))) {
    if (existsSync(join(from, dir, file))) throw new Error(`${dir}/${file} already exists in the host theme`);
    cpSync(join(pack, dir, file), join(out, dir, file));
    copied++;
  }
}

// 2. Storefront strings. Horizon's locale file has translator comments (// lines) that a JSON
//    round trip would drop, so the pack's key goes in as text before the closing brace.
const strings = JSON.parse(readFileSync(join(pack, 'locales/en.default.json'), 'utf8'));
{
  const path = join(out, 'locales/en.default.json');
  const text = readFileSync(path, 'utf8');
  if (/^\s*"sectionsmith"\s*:/m.test(text)) throw new Error('locales/en.default.json already has a "sectionsmith" key');
  const end = text.lastIndexOf('}');
  const body = JSON.stringify({ sectionsmith: strings.sectionsmith }, null, 2).slice(1, -1).trimEnd();
  writeFileSync(path, `${text.slice(0, end).trimEnd()},${body}\n}\n`);
}

// 3. Color schemes for the pack: the playground's definition and schemes, with plain labels
//    (Horizon's schema translations don't have the pack's keys).
const packSchema = JSON.parse(readFileSync(join(pack, 'config/settings_schema.json'), 'utf8'));
const packGroup = packSchema.flatMap((group) => group.settings ?? []).find((setting) => setting.type === 'color_scheme_group');
const labels = { background: 'Background', text: 'Text', accent: 'Accent', button: 'Button', button_label: 'Button label', secondary_button_label: 'Secondary button label' };
const schemeGroup = {
  ...packGroup,
  definition: packGroup.definition.map((setting) => ({ ...setting, label: labels[setting.id] ?? setting.id })),
};
edit('config/settings_schema.json', (groups) => {
  if (groups.some((group) => (group.settings ?? []).some((setting) => setting.type === 'color_scheme_group'))) {
    throw new Error('the host theme already has a color scheme group; use it instead of adding one');
  }
  const colors = groups.findIndex((group) => (group.settings ?? []).some((setting) => setting.type === 'color_palette'));
  groups.splice(colors + 1, 0, {
    name: 'Section color schemes',
    settings: [
      { type: 'paragraph', content: 'Color schemes for the Sectionsmith sections. Horizon\'s own sections use the colors above.' },
      schemeGroup,
    ],
  });
});

// 4. Theme settings: the playground's schemes, fonts, text color and button radius.
const packData = JSON.parse(readFileSync(join(pack, 'config/settings_data.json'), 'utf8'));
const packPreset = packData.presets[packData.current];
edit('config/settings_data.json', (data) => {
  if (typeof data.current !== 'object') throw new Error('expected settings_data.json "current" to hold the settings');
  Object.assign(data.current, {
    color_schemes: packPreset.color_schemes,
    type_heading_font: packPreset.type_header_font,
    type_accent_font: packPreset.type_header_font,
    type_body_font: packPreset.type_body_font,
    type_subheading_font: 'dm_sans_n5',
    button_border_radius_primary: packPreset.button_radius,
    button_border_radius_secondary: packPreset.button_radius,
  });
  data.current.color_palette = { ...data.current.color_palette, foreground: packPreset.color_schemes['scheme-1'].settings.text };
});

// 5. The demo: countdown bar in the header group, the other sections on the home page.
const demo = JSON.parse(readFileSync(join(pack, 'templates/index.json'), 'utf8'));
const bar = demo.order.find((key) => demo.sections[key].type === 'ss-countdown-bar');
edit('sections/header-group.json', (group) => {
  if (group.sections[bar]) throw new Error(`header-group.json already has a "${bar}" section`);
  for (const [key, section] of Object.entries(group.sections)) {
    if (section.type === 'header-announcements') section.disabled = true;
    else if (key === bar) throw new Error(`section key clash: ${key}`);
  }
  group.sections = { [bar]: demo.sections[bar], ...group.sections };
  group.order = [bar, ...group.order];
});
edit('templates/index.json', (template) => {
  template.sections = Object.fromEntries(demo.order.filter((key) => key !== bar).map((key) => [key, demo.sections[key]]));
  template.order = demo.order.filter((key) => key !== bar);
});

console.log(`Built ${out}: ${copied} pack files, sectionsmith strings, 4 color schemes, home page with ${demo.order.length - 1} sections, countdown bar in the header.`);
