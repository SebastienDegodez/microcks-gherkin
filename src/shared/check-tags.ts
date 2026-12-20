import type { GherkinDocument, Tag } from '@cucumber/messages';
import { Ajv2020, type ErrorObject, type ValidateFunction } from 'ajv/dist/2020.js';
import type { Diagnostic } from './diagnostic.js';
import { valueAt } from './json.js';
import type { FeatureFile } from './feature-files.js';
import { tagSchemaText } from './tag-schema.js';
import { argumentValue, toolTag, type ToolTag } from './tags.js';

interface TagSchema {
  readonly properties: Record<string, unknown>;
}

function allTags(document: GherkinDocument): Tag[] {
  const feature = document.feature;
  if (!feature) return [];
  const scenarios = feature.children.flatMap((child) =>
    (child.scenario ? [child.scenario] : []).concat(
      child.rule?.children.flatMap((ruleChild) => (ruleChild.scenario ? [ruleChild.scenario] : [])) ?? [],
    ),
  );
  return [
    ...feature.tags,
    ...feature.children.flatMap((child) => child.rule?.tags ?? []),
    ...scenarios.flatMap((scenario) => scenario.tags.concat(scenario.examples.flatMap((block) => block.tags))),
  ];
}

function distance(a: string, b: string): number {
  const previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    let diagonal = previous[0] ?? 0;
    previous[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const above = previous[j] ?? 0;
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      previous[j] = Math.min(above + 1, (previous[j - 1] ?? 0) + 1, diagonal + cost);
      diagonal = above;
    }
  }
  return previous[b.length] ?? 0;
}

function unknownTag(name: string, known: readonly string[]): string {
  const closest = known
    .map((candidate) => ({ candidate, gap: distance(name, candidate) }))
    .toSorted((left, right) => left.gap - right.gap)[0];
  const hint = closest && closest.gap <= 2 ? `, did you mean @${closest.candidate}?` : '';
  return `@${name} is not a microcks-gherkin tag${hint}`;
}

function describe(error: ErrorObject, value: unknown): string {
  const where = error.instancePath.split('/').slice(2).join('.');
  const prefix = where ? `${where} ` : '';
  if (error.instancePath.endsWith('/status') || error.instancePath === '/status') {
    return `${JSON.stringify(value)} is not an HTTP status`;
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
  return first ? describe(first, valueAt(document, first.instancePath)) : 'is not valid';
}

/** Checks every microcks-gherkin tag of the features against the tag schema. */
export function checkTags(features: readonly FeatureFile[]): Diagnostic[] {
  const schema: TagSchema = JSON.parse(tagSchemaText());
  const known = Object.keys(schema.properties);
  const validate = new Ajv2020({ allErrors: false, strict: true }).compile(schema);
  return features.flatMap(({ file, document }) =>
    allTags(document).flatMap((raw) => {
      const tag = toolTag(raw);
      if (!tag) return [];
      const at = { file, line: tag.line, column: tag.column };
      if (!known.includes(tag.name)) return [{ ...at, message: unknownTag(tag.name, known) }];
      const argument = argumentValue(tag);
      if (!argument.ok) return [{ ...at, message: `@${tag.name}: ${argument.problem}` }];
      const problem = schemaProblem(validate, tag, argument.value);
      return problem ? [{ ...at, message: `@${tag.name}: ${problem}` }] : [];
    }),
  );
}
