import { isRecord, valueAt as at } from '../shared/json.js';

/** A generated example, as far as choosing a dispatcher is concerned. */
export interface Exchange {
  readonly name: string;
  readonly pathParameters: Readonly<Record<string, unknown>>;
  readonly queryParameters: Readonly<Record<string, unknown>>;
  readonly headers: Readonly<Record<string, unknown>>;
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


type Exchanges = readonly [Exchange, ...Exchange[]];

function byParameters(exchanges: Exchanges, dispatcher: string, pick: (exchange: Exchange) => Readonly<Record<string, unknown>>): Dispatch | undefined {
  if (!tellsApart(exchanges.map(pick))) return undefined;
  return { dispatcher, dispatcherRules: Object.keys(pick(exchanges[0])).join(' && ') };
}

function byBody(exchanges: Exchanges): Dispatch | undefined {
  const pointer = leafPointers(exchanges[0].body).find((candidate) =>
    tellsApart(exchanges.map((exchange) => at(exchange.body, candidate))),
  );
  if (pointer === undefined) return undefined;
  // Written by hand so that the cases keep the order of the examples.
  const cases = [
    ...exchanges.map((exchange) => [String(at(exchange.body, pointer)), exchange.name]),
    ['default', exchanges[0].name],
  ]
    .map(([value, name]) => `${JSON.stringify(value)}: ${JSON.stringify(name)}`)
    .join(', ');
  return {
    dispatcher: 'JSON_BODY',
    dispatcherRules: `{"exp": ${JSON.stringify(pointer)}, "operator": "equals", "cases": {${cases}}}`,
  };
}

/** One request value a script can read, and how it reads it. */
interface Element {
  readonly read: string;
  readonly valueOf: (exchange: Exchange) => unknown;
}

function elementsOf(exchanges: Exchanges): Element[] {
  const [first] = exchanges;
  const headers = Object.keys(first.headers).map((name) => ({
    read: `header(${JSON.stringify(name)})`,
    // Headers and query parameters always reach the script as text.
    valueOf: (exchange: Exchange) => String(exchange.headers[name]),
  }));
  const query = Object.keys(first.queryParameters).map((name) => ({
    read: `query(${JSON.stringify(name)})`,
    valueOf: (exchange: Exchange) => String(exchange.queryParameters[name]),
  }));
  const body = leafPointers(first.body).map((pointer) => ({
    read: `field(${JSON.stringify(pointer.split('/').slice(1))})`,
    valueOf: (exchange: Exchange) => at(exchange.body, pointer),
  }));
  return [...headers, ...query, ...body].filter(
    (element) => new Set(exchanges.map((exchange) => JSON.stringify(element.valueOf(exchange)))).size > 1,
  );
}

const scriptHelpers = [
  'var body = {};',
  'try { body = JSON.parse(mockRequest.requestContent()); } catch (e) {}',
  'function header(name) { var values = mockRequest.getRequestHeader(name); return values.length > 0 ? values[0] : undefined; }',
  'function query(name) { var values = (mockRequest.getRequest().parameters || {})[name]; return values && values.length > 0 ? values[0] : undefined; }',
  'function field(path) { return path.reduce(function (node, key) { return node == null ? undefined : node[key]; }, body); }',
];

function condition(element: Element, exchange: Exchange): string {
  return `${element.read} === ${JSON.stringify(element.valueOf(exchange))}`;
}

function byScript(exchanges: Exchanges): Dispatch | undefined {
  const elements = elementsOf(exchanges);
  const combinations = exchanges.map((exchange) => elements.map((element) => element.valueOf(exchange)));
  if (!tellsApart(combinations)) return undefined;
  const choices = exchanges.map(
    (exchange) => `if (${elements.map((element) => condition(element, exchange)).join(' && ')}) return ${JSON.stringify(exchange.name)};`,
  );
  return {
    dispatcher: 'JS',
    dispatcherRules: [...scriptHelpers, ...choices, `return ${JSON.stringify(exchanges[0].name)};`].join('\n'),
  };
}

/**
 * The dispatcher Microcks needs to answer each example: by path, then by
 * query, then by one body value, then by a script that combines headers, query
 * and body values. Undefined when nothing tells them apart.
 */
export function deduceDispatch(exchanges: Exchanges): Dispatch | undefined {
  return (
    byParameters(exchanges, 'URI_PARTS', (exchange) => exchange.pathParameters) ??
    byParameters(exchanges, 'URI_PARAMS', (exchange) => exchange.queryParameters) ??
    byBody(exchanges) ??
    byScript(exchanges)
  );
}

/** The variables whose value is a scalar: Microcks reads them as GraphQL arguments. */
function scalarVariables(exchange: Exchange): Readonly<Record<string, unknown>> {
  return Object.fromEntries(Object.entries(isRecord(exchange.body) ? exchange.body : {}).filter(([, value]) => typeof value !== 'object'));
}

/**
 * A GraphQL operation's examples, their body being the variables: by the
 * scalar arguments (QUERY_ARGS), else by one value of the variables
 * (JSON_BODY). Undefined when neither does.
 */
export function deduceGraphQLDispatch(exchanges: Exchanges): Dispatch | undefined {
  return byParameters(exchanges, 'QUERY_ARGS', scalarVariables) ?? byBody(exchanges);
}
