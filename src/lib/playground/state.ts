import { presetState, templateState } from '../theme/schema';
import type { SectionSchema, SectionState, ThemeTemplate } from '../theme/types';

/** Shopify ids JSON-template sections as template--<template id>__<key>. */
export function templateSectionId(key: string): string {
  return `template--sectionsmith__${key}`;
}

/** The section's content in templates/index.json, which doubles as the demo content. */
export function demoState(schema: SectionSchema, template: ThemeTemplate, type: string): SectionState {
  const key = template.order.find((entry) => template.sections[entry]?.type === type);
  if (!key) return presetState(schema, type, templateSectionId(type));
  return templateState(schema, template.sections[key], templateSectionId(key));
}

export function freshPresetState(schema: SectionSchema, type: string, sectionId: string): SectionState {
  return presetState(schema, type, sectionId);
}

const DEMO_DAYS_AHEAD = 9;

export function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * The countdown demo must always be running, so the playground moves its end date to
 * nine days after "now" (build time on the server, page load in the browser).
 */
export function withLiveDemoDate(state: SectionState, now: Date): SectionState {
  if (state.type !== 'ss-countdown-bar') return state;
  const end = new Date(now.getTime() + DEMO_DAYS_AHEAD * 86_400_000);
  return { ...state, settings: { ...state.settings, end_date: isoDate(end) } };
}
