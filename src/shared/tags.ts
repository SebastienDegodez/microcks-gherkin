import type { Tag } from '@cucumber/messages';

/** A tag that belongs to microcks-gherkin, with its raw argument. */
export interface ToolTag {
  readonly name: string;
  readonly argument: string | undefined;
  readonly line: number;
  readonly column: number;
}

const tagWithArgument = /^@([^()]+)\((.*)\)$/su;
const legacyOperation = /^@operation:(.+)$/u;

/**
 * Picks out the tags that belong to microcks-gherkin: any tag with an
 * argument in parentheses, @no-example and @operation:VERB_/path. Other
 * tags (@smoke, @wip…) belong to the team and are left alone.
 */
export function toolTag(tag: Tag): ToolTag | undefined {
  const { line, column = 1 } = tag.location;
  const withArgument = tagWithArgument.exec(tag.name);
  if (withArgument) return { name: withArgument[1] ?? '', argument: withArgument[2], line, column };
  const operation = legacyOperation.exec(tag.name);
  if (operation) return { name: 'operation', argument: operation[1], line, column };
  if (tag.name === '@no-example') return { name: 'no-example', argument: undefined, line, column };
  return undefined;
}

const jsonTags = new Set(['api', 'request', 'response', 'values', 'dispatch']);
const numberTags = new Set(['status']);

export type ArgumentValue =
  | { readonly ok: true; readonly value: unknown }
  | { readonly ok: false; readonly problem: string };

/** The argument as the schema sees it: JSON, a number, text, or true. */
export function argumentValue(tag: ToolTag): ArgumentValue {
  if (tag.argument === undefined) return { ok: true, value: true };
  if (jsonTags.has(tag.name)) {
    try {
      return { ok: true, value: JSON.parse(tag.argument) as unknown };
    } catch {
      return { ok: false, problem: 'the argument is not valid JSON' };
    }
  }
  if (numberTags.has(tag.name) && /^\d+$/u.test(tag.argument)) {
    return { ok: true, value: Number(tag.argument) };
  }
  return { ok: true, value: tag.argument };
}
