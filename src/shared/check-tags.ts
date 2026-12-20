import type { GherkinDocument, Tag } from '@cucumber/messages';
import { closest, distance } from 'fastest-levenshtein';
import { Ajv2020, type ErrorObject, type ValidateFunction } from 'ajv/dist/2020.js';
import type { Diagnostic } from './diagnostic.js';
import { valueAt } from './json.js';
import type { FeatureFile } from './feature-files.js';
import { scenariosOf } from './gherkin-tree.js';
import { tagSchemaText } from './tag-schema.js';
import { argumentOf, toolTag, type ToolTag } from './tags.js';

interface TagSchema {
  readonly properties: Record<string, unknown>;
}

function allTags(document: GherkinDocument): Tag[] {
  const scenarios = scenariosOf(document);
  return [
    ...(document.feature?.tags ?? []),
    ...new Set(scenarios.flatMap(({ inheritedTags }) => inheritedTags[1] ?? [])),
    ...scenarios.flatMap(({ scenario }) => scenario.tags.concat(scenario.examples.flatMap((block) => block.tags))),
  ];
}

function unknownTag(name: string, known: readonly string[]): string {
  const nearest = closest(name, [...known]);
  const hint = distance(name, nearest) <= 2 ? `, did you mean @${nearest}?` : '';
  return `@${name} is not a microcks-gherkin tag${hint}`;
}

function describe(error: ErrorObject, value: unknown): string {
  const where = error.instancePath.split('/').slice(2).join('.');
  const prefix = where ? `${where} ` : '';
  if (error.instancePath.endsWith('/status') || error.instancePath === '/status') {
    return `${String(value)} is not an HTTP status`;
  }
  if (error.keyword === 'required') return `${prefix}${String(error.params['missingProperty'])} is missing`;
  if (error.keyword === 'additionalProperties') {
    return `${prefix}${String(error.params['additionalProperty'])} is not allowed`;
  }
  return `${prefix}${error.message ?? 'is not valid'}`;
}

function schemaProblem(validate: ValidateFunction, tag: ToolTag, value: unknown): string | undefined {
  const document = { [tag.name]: value };
  if (validate(document)) return undefined;
  const [first] = validate.errors ?? [];
  return first && describe(first, valueAt(document, first.instancePath));
}

/** Checks every microcks-gherkin tag of the features against the tag schema. */
export function checkTags(features: readonly FeatureFile[]): Diagnostic[] {
  const schema: TagSchema = JSON.parse(tagSchemaText());
  const known = Object.keys(schema.properties);
  const validate = new Ajv2020().compile(schema);
  return features.flatMap(({ file, document }) =>
    allTags(document).flatMap((raw) => {
      const tag = toolTag(raw);
      if (!tag) return [];
      const at = { file, line: tag.line, column: tag.column };
      if (!known.includes(tag.name)) return [{ ...at, message: unknownTag(tag.name, known) }];
      let argument: unknown;
      try {
        argument = argumentOf(tag);
      } catch {
        return [{ ...at, message: `@${tag.name}: the argument is not valid JSON` }];
      }
      const problem = schemaProblem(validate, tag, argument);
      return problem ? [{ ...at, message: `@${tag.name}: ${problem}` }] : [];
    }),
  );
}
