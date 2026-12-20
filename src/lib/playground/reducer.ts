import { blockSchema, defaultsFor } from '../theme/schema';
import type { BlockState, SectionSchema, SectionState, SettingValue } from '../theme/types';

export type Target = { kind: 'section' } | { kind: 'block'; id: string };

export type Action =
  | { type: 'set'; target: Target; id: string; value: SettingValue }
  | { type: 'add-block'; block: BlockState }
  | { type: 'remove-block'; id: string }
  | { type: 'move-block'; id: string; delta: -1 | 1 }
  | { type: 'replace'; state: SectionState };

export function sectionReducer(state: SectionState, action: Action): SectionState {
  switch (action.type) {
    case 'set': {
      if (action.target.kind === 'section') {
        return { ...state, settings: { ...state.settings, [action.id]: action.value } };
      }
      const blockId = action.target.id;
      return {
        ...state,
        blocks: state.blocks.map((block) =>
          block.id === blockId ? { ...block, settings: { ...block.settings, [action.id]: action.value } } : block,
        ),
      };
    }
    case 'add-block':
      return { ...state, blocks: [...state.blocks, action.block] };
    case 'remove-block':
      return { ...state, blocks: state.blocks.filter((block) => block.id !== action.id) };
    case 'move-block': {
      const index = state.blocks.findIndex((block) => block.id === action.id);
      const next = index + action.delta;
      if (index < 0 || next < 0 || next >= state.blocks.length) return state;
      const blocks = [...state.blocks];
      [blocks[index], blocks[next]] = [blocks[next], blocks[index]];
      return { ...state, blocks };
    }
    case 'replace':
      return action.state;
  }
}

/** A new block with its schema defaults and a Shopify-style random id. */
export function newBlock(schema: SectionSchema, type: string, existing: BlockState[]): BlockState {
  const alphabet = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let id = '';
  do {
    id = `${type}_${Array.from({ length: 6 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('')}`;
  } while (existing.some((block) => block.id === id));
  return { id, type, settings: defaultsFor(blockSchema(schema, type)?.settings) };
}
