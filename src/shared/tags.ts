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

const jsonTags = new Set(['api', 'request', 'response', 'message', 'values', 'dispatch']);
const numberTags = new Set(['status']);

/**
 * The argument as the schema sees it: JSON, a number, text, or true.
 * Throws a SyntaxError when a JSON argument is not valid JSON.
 */
export function argumentOf(tag: ToolTag): unknown {
  if (tag.argument === undefined) return true;
  if (jsonTags.has(tag.name)) return JSON.parse(tag.argument);
  const number = Number(tag.argument);
  return numberTags.has(tag.name) && Number.isInteger(number) ? number : tag.argument;
}
