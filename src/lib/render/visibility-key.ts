/** Key used for a setting's visibility: "section:<id>" or "block:<blockId>:<id>". */
export function visibilityKey(settingId: string, blockId?: string): string {
  return blockId ? `block:${blockId}:${settingId}` : `section:${settingId}`;
}
