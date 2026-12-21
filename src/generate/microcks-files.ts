import type { Diagnostic } from '../shared/diagnostic.js';
import { isRecord } from '../shared/json.js';
import type { Case } from './cases.js';
import { deduceDispatch, deduceGraphQLDispatch, type Exchange } from './dispatcher.js';
import { eventVerbs, graphqlVerbs, type Mapping } from './mapping.js';
import { resolve } from './templates.js';

type Document = Record<string, unknown>;

export interface MicrocksFile {
  readonly name: string;
  readonly content: Document;
}

export interface Generated {
  readonly files: readonly MicrocksFile[];
  readonly problems: readonly Diagnostic[];
  readonly warnings: readonly string[];
}

interface Example extends Exchange {
  readonly api: { readonly name: string; readonly version: string };
  readonly operation: string;
  readonly event: boolean;
  readonly graphql: boolean;
  readonly dispatch: Case['mapping']['dispatch'];
  readonly content: Document;
}

type Exchanged = Omit<Exchange, 'name'> & { content: Document };

function record(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {};
}

function withoutEmpty(entries: Record<string, unknown>): Document {
  return Object.fromEntries(
    Object.entries(entries).filter(([, value]) => value !== undefined && !(isRecord(value) && Object.keys(value).length === 0)),
  );
}

function eventOf(mapping: Mapping, row: Case['row']): Document {
  if (mapping.request ?? mapping.response) throw new Error('an event takes @message, not @request, @response or @status');
  if (!mapping.message) throw new Error('no @message says what the event carries');
  const message = record(resolve(mapping.message, row, mapping.values ?? {}));
  return { eventMessage: withoutEmpty({ headers: message['headers'], payload: message['payload'] }) };
}

/** A gRPC call: Microcks takes the request and response messages as JSON bodies. */
function rpcOf(mapping: Mapping, row: Case['row']): Exchanged {
  const { request = {}, response = {} } = mapping;
  if (Object.keys({ ...request, ...response }).some((key) => key !== 'body')) {
    throw new Error('an rpc takes only a body in @request and @response, no path, query, headers, @status or @media');
  }
  const content = record(resolve({ request, response }, row, mapping.values ?? {}));
  return { pathParameters: {}, queryParameters: {}, headers: {}, body: record(content['request'])['body'], content: withoutEmpty(content) };
}

function exchangeOf(mapping: Mapping, row: Case['row']): Exchanged {
  const translations = mapping.values ?? {};
  const request = record(resolve(mapping.request ?? {}, row, translations));
  const response = record(resolve(mapping.response ?? {}, row, translations));
  const pathParameters = record(request['path']);
  const queryParameters = record(request['query']);
  const content = {
    request: withoutEmpty({
      parameters: { ...pathParameters, ...queryParameters },
      headers: request['headers'],
      body: request['body'],
    }),
    response: withoutEmpty({
      status: `${Number(response['status'] ?? 200)}`,
      mediaType: response['mediaType'] ?? (response['body'] === undefined ? undefined : 'application/json'),
      headers: response['headers'],
      body: response['body'],
    }),
  };
  return {
    pathParameters,
    queryParameters,
    headers: record(request['headers']),
    body: request['body'],
    content: withoutEmpty(content),
  };
}

/** A GraphQL exchange is told apart by its variables. */
function graphqlOf(mapping: Mapping, exchange: Exchanged): Exchanged {
  const { request = {}, response = {} } = mapping;
  if ([request['path'], request['query'], response['status'], response['mediaType']].some((value) => value !== undefined)) {
    throw new Error('a GraphQL operation takes no path, query, @status or @media: all is in the body');
  }
  return { ...exchange, body: record(exchange.body)['variables'] };
}

function exampleOf(example: Case): Example {
  const { mapping, row } = example;
  if (!mapping.api) throw new Error('no @api says which API this example belongs to');
  if (!mapping.operation) throw new Error('no @get, @post, @send… says which operation this example exercises');
  const { method, path } = mapping.operation;
  const event = eventVerbs.has(method);
  if (!event && mapping.message) throw new Error('@message is for an event (@send, @subscribe…), not @post…');
  const rpc = method === 'RPC';
  const graphql = graphqlVerbs.has(method);
  const exchange = event
    ? { pathParameters: {}, queryParameters: {}, headers: {}, body: undefined, content: eventOf(mapping, row) }
    : (rpc ? rpcOf : exchangeOf)(mapping, row);
  return {
    ...(graphql ? graphqlOf(mapping, exchange) : exchange),
    name: example.name,
    api: mapping.api,
    // Microcks names a gRPC or GraphQL operation by its method or field alone.
    operation: rpc || graphql ? path : `${method} ${path}`,
    event,
    graphql,
    dispatch: mapping.dispatch,
  };
}

function groupBy<T>(items: readonly T[], key: (item: T) => string): [T, ...T[]][] {
  const groups = new Map<string, [T, ...T[]]>();
  for (const item of items) {
    const group = groups.get(key(item));
    if (group) group.push(item);
    else groups.set(key(item), [item]);
  }
  return [...groups.values()];
}

function list(names: readonly string[]): string {
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1) ?? ''}`;
}

/** The APIExamples and APIMetadata of each API the cases describe. */
export function microcksFiles(cases: readonly Case[]): Generated {
  const examples: Example[] = [];
  const problems: Diagnostic[] = [];
  for (const example of cases) {
    try {
      examples.push(exampleOf(example));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      problems.push({ file: example.file, line: example.line, column: 1, message: `${example.name}: ${message}` });
    }
  }
  const files: MicrocksFile[] = [];
  const warnings: string[] = [];
  for (const apiExamples of groupBy(examples, ({ api }) => `${api.name}\u0000${api.version}`)) {
    const [{ api }] = apiExamples;
    const metadata = { name: api.name, version: api.version };
    const operations: Document = {};
    const dispatchers: Document = {};
    for (const exchanges of groupBy(apiExamples, (example) => example.operation)) {
      const [{ operation }] = exchanges;
      operations[operation] = Object.fromEntries(exchanges.map((example) => [example.name, example.content]));
      const forced = exchanges.find((example) => example.dispatch)?.dispatch;
      if (forced) {
        dispatchers[operation] = forced;
      } else if (exchanges.length > 1 && !exchanges[0].event) {
        const dispatch = (exchanges[0].graphql ? deduceGraphQLDispatch : deduceDispatch)(exchanges);
        if (dispatch) dispatchers[operation] = dispatch;
        else warnings.push(`${operation}: no request value tells ${list(exchanges.map(({ name }) => name))} apart, so no dispatcher is set`);
      }
    }
    const header = { apiVersion: 'mocks.microcks.io/v1alpha1' };
    files.push({ name: `${metadata.name}-examples.yaml`, content: { ...header, kind: 'APIExamples', metadata, operations } });
    if (Object.keys(dispatchers).length > 0) {
      files.push({ name: `${metadata.name}-metadata.yaml`, content: { ...header, kind: 'APIMetadata', metadata, operations: dispatchers } });
    }
  }
  return { files, problems, warnings };
}
