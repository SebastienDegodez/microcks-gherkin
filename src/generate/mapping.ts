import type { Tag } from '@cucumber/messages';
import { isRecord } from '../shared/json.js';
import { argumentValue, toolTag } from '../shared/tags.js';

export type Json = unknown;

/** Everything the tags of one Examples row say, once merged. */
export interface Mapping {
  readonly api?: { readonly name: string; readonly version: string };
  readonly operation?: { readonly method: string; readonly path: string };
  readonly request?: Record<string, Json>;
  readonly response?: Record<string, Json>;
  readonly values?: Record<string, Record<string, Json>>;
  readonly example?: string;
  readonly dispatch?: { readonly dispatcher: string; readonly dispatcherRules?: string };
  readonly noExample?: boolean;
}

const verbs = new Set(['get', 'post', 'put', 'patch', 'delete', 'head', 'options']);


/** Objects merge key by key; anything else is replaced by the later value. */
export function deepMerge(base: unknown, later: unknown): unknown {
  if (!isRecord(base) || !isRecord(later)) return later;
  const merged: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(later)) merged[key] = deepMerge(merged[key], value);
  return merged;
}

function fragment(name: string, value: unknown): Record<string, unknown> {
  if (verbs.has(name)) return { operation: { method: name.toUpperCase(), path: value } };
  switch (name) {
    case 'operation': {
      const [method, ...path] = String(value).split('_');
      return { operation: { method, path: path.join('_') } };
    }
    case 'status':
      return { response: { status: value } };
    case 'media':
      return { response: { mediaType: value } };
    case 'no-example':
      return { noExample: true };
    default:
      return { [name]: value };
  }
}

/** Merges the tags of one level after another, the most precise last. */
export function mappingOf(levels: readonly (readonly Tag[])[]): Mapping {
  let merged: unknown = {};
  for (const raw of levels.flat()) {
    const tag = toolTag(raw);
    if (!tag) continue;
    const argument = argumentValue(tag);
    if (argument.ok) merged = deepMerge(merged, fragment(tag.name, argument.value));
  }
  // The tag schema was checked before: the merged tags have the Mapping shape.
  return isRecord(merged) ? merged : {};
}
