import type { Scenario, Tag } from '@cucumber/messages';
import type { FeatureFile } from '../shared/feature-files.js';
import { mappingOf, type Mapping } from './mapping.js';
import type { Row } from './templates.js';

/** One example to generate: an Examples row, or a plain scenario. */
export interface Case {
  readonly file: string;
  readonly line: number;
  readonly name: string;
  readonly mapping: Mapping;
  readonly row: Row;
}

function scenariosOf(feature: NonNullable<FeatureFile['document']['feature']>) {
  return feature.children.flatMap((child) => [
    ...(child.scenario ? [{ ruleTags: [] as readonly Tag[], scenario: child.scenario }] : []),
    ...(child.rule?.children.flatMap((ruleChild) =>
      ruleChild.scenario ? [{ ruleTags: child.rule?.tags ?? [], scenario: ruleChild.scenario }] : [],
    ) ?? []),
  ]);
}

function casesOfScenario(file: string, levels: readonly (readonly Tag[])[], scenario: Scenario): Case[] {
  if (scenario.examples.length === 0) {
    const mapping = mappingOf(levels);
    const name = mapping.example ?? scenario.name;
    return [{ file, line: scenario.location.line, name, mapping, row: {} }];
  }
  const counters = new Map<string, number>();
  return scenario.examples.flatMap((block) => {
    const mapping = mappingOf([...levels, block.tags]);
    const base = mapping.example ?? scenario.name;
    const columns = block.tableHeader?.cells.map((header) => header.value) ?? [];
    return block.tableBody.map((tableRow) => {
      const count = (counters.get(base) ?? 0) + 1;
      counters.set(base, count);
      const row = Object.fromEntries(columns.map((column, index) => [column, tableRow.cells[index]?.value ?? '']));
      return { file, line: tableRow.location.line, name: `${base}-${count}`, mapping, row };
    });
  });
}

/** Every example the features describe, @no-example ones left out. */
export function casesOf(features: readonly FeatureFile[]): Case[] {
  return features.flatMap(({ file, document }) => {
    const feature = document.feature;
    if (!feature) return [];
    return scenariosOf(feature).flatMap(({ ruleTags, scenario }) =>
      casesOfScenario(file, [feature.tags, ruleTags, scenario.tags], scenario),
    );
  }).filter((example) => example.mapping.noExample !== true);
}
