import type { GherkinDocument, Scenario, Tag } from '@cucumber/messages';

export interface PlacedScenario {
  /** Tags of the feature, then of the rule (none outside a rule). */
  readonly inheritedTags: readonly (readonly Tag[])[];
  readonly scenario: Scenario;
}

/** Every scenario of a document, inside rules or not, with the tags it inherits. */
export function scenariosOf(document: GherkinDocument): PlacedScenario[] {
  const features = document.feature ? [document.feature] : [];
  return features.flatMap((feature) =>
    feature.children.flatMap(({ scenario, rule }) => {
      if (scenario) return [{ inheritedTags: [feature.tags], scenario }];
      if (!rule) return [];
      return rule.children.flatMap((child) =>
        child.scenario ? [{ inheritedTags: [feature.tags, rule.tags], scenario: child.scenario }] : [],
      );
    }),
  );
}
