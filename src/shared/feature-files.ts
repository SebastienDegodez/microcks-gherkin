import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { AstBuilder, GherkinClassicTokenMatcher, Parser } from '@cucumber/gherkin';
import { IdGenerator, type GherkinDocument } from '@cucumber/messages';
import type { Diagnostic } from './diagnostic.js';

export interface FeatureFile {
  /** Path relative to the folder given on the command line. */
  readonly file: string;
  readonly document: GherkinDocument;
}

export interface FeatureFolder {
  readonly features: readonly FeatureFile[];
  readonly problems: readonly Diagnostic[];
}

function featurePaths(folder: string): string[] {
  return readdirSync(folder, { recursive: true, encoding: 'utf8' })
    .filter((path) => path.endsWith('.feature'))
    .toSorted()
    .map((path) => join(folder, path));
}

/** Reads and parses every .feature file under a folder. */
export function readFeatureFolder(folder: string): FeatureFolder {
  const features: FeatureFile[] = [];
  const problems: Diagnostic[] = [];
  for (const path of featurePaths(folder)) {
    const file = relative(folder, path);
    const parser = new Parser(new AstBuilder(IdGenerator.uuid()), new GherkinClassicTokenMatcher());
    try {
      features.push({ file, document: parser.parse(readFileSync(path, 'utf8')) });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      problems.push({ file, line: 1, column: 1, message: `not valid Gherkin: ${message}` });
    }
  }
  return { features, problems };
}
