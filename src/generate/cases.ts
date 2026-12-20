import type { Scenario, Tag } from '@cucumber/messages';
import type { FeatureFile } from '../shared/feature-files.js';
import { scenariosOf } from '../shared/gherkin-tree.js';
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

function casesOfScenario(file: string, levels: readonly (readonly Tag[])[], scenario: Scenario): Case[] {
  if (scenario.examples.length === 0) {
    const mapping = mappingOf(levels);
    return [{ file, line: scenario.location.line, name: mapping.example ?? scenario.name, mapping, row: {} }];
  }
  const counters = new Map<string, number>();
  return scenario.examples.flatMap((block) => {
    const mapping = mappingOf([...levels, block.tags]);
    const base = mapping.example ?? scenario.name;
    const columns = (block.tableHeader?.cells ?? []).map((header) => header.value);
    return block.tableBody.map((tableRow) => {
      const count = (counters.get(base) ?? 0) + 1;
      counters.set(base, count);
      const row = Object.fromEntries(tableRow.cells.map((cell, index) => [columns[index], cell.value]));
      return { file, line: tableRow.location.line, name: `${base}-${count}`, mapping, row };
    });
  });
}

/** Every example the features describe, @no-example ones left out. */
export function casesOf(features: readonly FeatureFile[]): Case[] {
  return features
    .flatMap(({ file, document }) =>
      scenariosOf(document).flatMap(({ inheritedTags, scenario }) =>
        casesOfScenario(file, [...inheritedTags, scenario.tags], scenario),
      ),
    )
    .filter((example) => example.mapping.noExample !== true);
}
