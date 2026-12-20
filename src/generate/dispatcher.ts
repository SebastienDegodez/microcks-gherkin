import { valueAt as at } from '../shared/json.js';

/** A generated example, as far as choosing a dispatcher is concerned. */
export interface Exchange {
  readonly name: string;
  readonly pathParameters: Readonly<Record<string, unknown>>;
  readonly queryParameters: Readonly<Record<string, unknown>>;
  readonly body: unknown;
}

export interface Dispatch {
  readonly dispatcher: string;
  readonly dispatcherRules: string;
}

function tellsApart(values: readonly unknown[]): boolean {
  const keys = values.map((value) => JSON.stringify(value));
  return keys.every((key) => key !== undefined) && new Set(keys).size === values.length;
}

function leafPointers(value: unknown, pointer = ''): string[] {
  if (typeof value !== 'object' || value === null) return pointer ? [pointer] : [];
  if (Array.isArray(value)) return [];
  return Object.entries(value).flatMap(([key, child]) => leafPointers(child, `${pointer}/${key}`));
}


function byParameters(exchanges: readonly Exchange[], dispatcher: string, pick: (exchange: Exchange) => Readonly<Record<string, unknown>>): Dispatch | undefined {
  const [first] = exchanges;
  const names = first ? Object.keys(pick(first)) : [];
  if (names.length === 0 || !tellsApart(exchanges.map(pick))) return undefined;
  return { dispatcher, dispatcherRules: names.join(' && ') };
}

function byBody(exchanges: readonly Exchange[]): Dispatch | undefined {
  const pointer = leafPointers(exchanges[0]?.body).find((candidate) =>
    tellsApart(exchanges.map((exchange) => at(exchange.body, candidate))),
  );
  if (pointer === undefined) return undefined;
  // Written by hand so that the cases keep the order of the examples.
  const cases = [
    ...exchanges.map((exchange) => [String(at(exchange.body, pointer)), exchange.name]),
    ['default', exchanges[0]?.name ?? ''],
  ]
    .map(([value, name]) => `${JSON.stringify(value)}: ${JSON.stringify(name)}`)
    .join(', ');
  return {
    dispatcher: 'JSON_BODY',
    dispatcherRules: `{"exp": ${JSON.stringify(pointer)}, "operator": "equals", "cases": {${cases}}}`,
  };
}

/**
 * The dispatcher Microcks needs to answer each example: by path, then by
 * query, then by one body value. Undefined when nothing tells them apart.
 */
export function deduceDispatch(exchanges: readonly Exchange[]): Dispatch | undefined {
  return (
    byParameters(exchanges, 'URI_PARTS', (exchange) => exchange.pathParameters) ??
    byParameters(exchanges, 'URI_PARAMS', (exchange) => exchange.queryParameters) ??
    byBody(exchanges)
  );
}
