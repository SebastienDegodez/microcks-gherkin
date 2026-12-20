export type Row = Readonly<Record<string, string>>;
export type Translations = Readonly<Record<string, Readonly<Record<string, unknown>>>>;

const whole = /^<([^<>:]+)(?::(string|int|number|boolean))?>$/u;
const anywhere = /<([^<>:]+)(?::(string|int|number|boolean))?>/gu;

export class MissingColumn extends Error {
  constructor(readonly column: string) {
    super(`<${column}> is not a column of the Examples table`);
  }
}

function cell(row: Row, column: string, translations: Translations): unknown {
  const text = row[column];
  if (text === undefined) throw new MissingColumn(column);
  const translated = translations[column];
  return translated && Object.hasOwn(translated, text) ? translated[text] : text;
}

function typed(value: unknown, type: string | undefined): unknown {
  if (typeof value !== 'string' || type === undefined || type === 'string') return value;
  if (type === 'boolean') return value === 'true';
  return type === 'int' ? Number.parseInt(value, 10) : Number(value);
}

/** Replaces every <column> of a template by the row's cell. */
export function resolve(template: unknown, row: Row, translations: Translations): unknown {
  if (typeof template === 'string') {
    const single = whole.exec(template);
    if (single) return typed(cell(row, single[1] ?? '', translations), single[2]);
    return template.replace(anywhere, (_, column: string) => String(cell(row, column, translations)));
  }
  if (Array.isArray(template)) return template.map((item) => resolve(item, row, translations));
  if (typeof template === 'object' && template !== null) {
    return Object.fromEntries(
      Object.entries(template).map(([key, value]) => [key, resolve(value, row, translations)]),
    );
  }
  return template;
}
