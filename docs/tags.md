# Tag grammar

The tags microcks-gherkin reads in a `.feature` file. The machine-readable
form is [`schemas/tags.schema.json`](../schemas/tags.schema.json), also
printed by `microcks-gherkin schema`.

## Which tags are read

A tag with an argument in parentheses (`@name(…)`), `@no-example` and
`@operation:VERB_/path` belong to microcks-gherkin; `lint` checks them all.
Any other tag (`@smoke`, `@wip`…) belongs to the team and is left alone.

## Where a tag goes

On the `Feature`, a `Rule`, a `Scenario` / `Scenario Outline`, or an
`Examples` block. A tag on an `Examples` block applies to its rows only: one
special case is one more `Examples` block, never one row.

## The tags

| Tag | Argument | Meaning |
|---|---|---|
| `@api({"name":"pastry","version":"2.0.0"})` | JSON | Microcks API name and version |
| `@get(/pastries/{name})`, `@post(/orders)`, `@put`, `@patch`, `@delete`, `@head`, `@options` | path | The operation the scenario exercises |
| `@operation:POST_/orders` | `VERB_/path` | Older form of the above, still accepted |
| `@send(announceBatch)`, `@receive(…)` | AsyncAPI 3 operation | The event's operation |
| `@subscribe(orders/placed)`, `@publish(…)` | AsyncAPI 2 channel | The event's operation |
| `@rpc(PlaceOrder)` | gRPC method | The method of the `.proto` service the scenario calls |
| `@message({…})` | JSON: `headers`, `payload` | Event template, for an event operation only |
| `@query(pastry)`, `@mutation(orderPastry)` | GraphQL field | The GraphQL operation, a field of the schema's `Query` or `Mutation` type |
| `@request({…})` | JSON: `path`, `query`, `headers`, `body` | Request template |
| `@response({…})` | JSON: `status`, `mediaType`, `headers`, `body` | Response template |
| `@status(422)` | HTTP status | Shorthand for `@response({"status":422})` |
| `@media(application/problem+json)` | media type | Shorthand for `@response({"mediaType":"…"})` |
| `@values({"customer":{"Claire":"c-042"}})` | JSON | Per column, business word → API value |
| `@example(order-accepted)` | name | Stable example name; rows get `-1`, `-2`… |
| `@dispatch({"dispatcher":"JSON_BODY","dispatcherRules":"/pastry"})` | JSON | Forces the Microcks dispatcher |
| `@no-example` | none | Generate nothing here |

The schema sees a tag as a document with one key, the tag name, and the
argument as its value: `@status(201)` is `{"status": 201}`,
`@post(/orders)` is `{"post": "/orders"}`, `@no-example` is
`{"no-example": true}`.

## Values in a template

| Form | In the template | Gives |
|---|---|---|
| Constant | `"currency":"EUR"` | `EUR` in every example |
| Column | `"size":"<size>"` | the cell, as text |
| Composition | `"ref":"CMD-<year>-<number>"` | `CMD-2026-0042` |
| Translation | `"customerId":"<customer>"` + `@values({"customer":{"Claire":"c-042"}})` | the cell says `Claire`, the API gets `c-042` |
| Typed | `"quantity":"<qty:int>"` | `3`, not `"3"` |

Types are `string`, `int`, `number` and `boolean`; the contract is never
read, so a cell stays text unless its placeholder is typed. One column may feed
several fields, in the request and in the response. Columns are named in
the team's language: `<quantité:int>` is fine.

Without `@status`, the response is `200`. With a body and no `@media`, the
media type is `application/json`.

## Several tags of the same name

They merge, as if written as one JSON. These two are the same:

```gherkin
@request({"body":{"pastry":"<pastry>","quantity":"<qty>"}})

@request({"body":{"pastry":"<pastry>"}}) @request({"body":{"quantity":"<qty>"}})
```

- Objects merge key by key, at any depth.
- Anything else (a string, a number, an array) is replaced, never combined.
- The most precise level wins: `Examples` > `Scenario` > `Rule` > `Feature`.
- At the same level, the last tag written wins.
- A shorthand is its long form: `@status(422)` and
  `@response({"status":422})` follow the same rules.

## Example names

`@example(order-accepted)` names the examples of a block `order-accepted-1`,
`order-accepted-2`…; without it, the scenario name is used the same way. A
plain scenario (no Examples) takes the name as is.

## Events

An event operation (`@send`, `@receive`, `@subscribe`, `@publish`) takes
`@message`, never `@request`, `@response`, `@status` or `@media`; a request-response
operation never takes `@message`. Each row gives one event. Microcks
publishes every event of an operation in turn, so events get no dispatcher.

| Protocol | Example |
|---|---|
| WebSocket (AsyncAPI 3, `@send`) | [oven-websocket](../examples/oven-websocket) |
| Kafka (AsyncAPI 2, `@subscribe`) | [orders-kafka](../examples/orders-kafka) |

## gRPC

`@rpc(PlaceOrder)` names the method as the `.proto` writes it: Microcks
names the operation after the method alone. `@api` names the service as
Microcks does: the package and the service (`org.acme.pastry.v1.PastryService`),
and the last segment of the package as version (`v1`) when the package has
more than two segments, the whole package otherwise.

The request and the response messages are JSON bodies: `@request({"body":{…}})`
and `@response({"body":{…}})`, nothing else. Path, query, headers, `@status`
and `@media` are refused. Fields take their protobuf JSON names
(lowerCamelCase: `customer_id` is `customerId`), and Microcks leaves out the
fields that hold their default value (`0`, `""`, `false`), so a dispatcher
cannot tell examples apart on such a value. The dispatcher is deduced from
the body as for REST (`JSON_BODY`, then `JS`).

| Example |
|---|
| [pastry-grpc](../examples/pastry-grpc) |

## GraphQL

`@query(pastry)` and `@mutation(orderPastry)` name the operation as
Microcks does: by the field of the schema's `Query` or `Mutation` type,
alone. `@request` gives the body a client sends, `query` and `variables`;
`@response` gives the body it gets back, `data` (and `errors`). Microcks
answers only the fields the query selects, so the query selects every field
of the response.

```gherkin
@query(pastry)
@request({"body":{"query":"query($name:String!){pastry(name:$name){name,price}}"}})
@request({"body":{"variables":{"name":"<pastry>"}}})
@response({"body":{"data":{"pastry":{"name":"<pastry>","price":"<price:number>"}}}})
```

A query holds no whitespace: commas separate fields as well, and `\u0020`
gives a space. A GraphQL operation answers 200 in JSON, so it takes no
`@status` or `@media`, nor a path or query parameter.

Its examples are told apart by their variables: by the scalar ones
(`QUERY_ARGS`, as Microcks reads arguments), else by the first value inside
the variables that differs in every example (`JSON_BODY`, which Microcks
evaluates on the variables). No script is deduced: when neither tells the
examples apart, `generate` warns and sets no dispatcher.

| Operations | Example |
|---|---|
| A query by a scalar argument, a mutation by an input object | [pastry-graphql](../examples/pastry-graphql) |

The contract is the GraphQL schema, with its Microcks name and version in a
`# microcksId: pastry-graphql:1.0.0` comment, matching `@api`.

## Dispatcher

Without `@dispatch`, the dispatcher of a REST or gRPC operation is deduced from what
tells its examples apart, in this order: the path parameters
(`URI_PARTS`), the query parameters (`URI_PARAMS`), the first body value
that differs in every example (`JSON_BODY`), then a script (`JS`) that
combines every header, query parameter and body value that varies. When even
that combination does not tell them apart, `generate` warns and sets no
dispatcher: it never invents one.

| Dispatcher | Example |
|---|---|
| `URI_PARTS`, `URI_PARAMS` | [catalog-rest](../examples/catalog-rest) |
| `JSON_BODY` | [pastry-rest](../examples/pastry-rest) |
| `JS` | [loyalty-rest](../examples/loyalty-rest) |

## Generated files

One `<name>-examples.yaml` (`APIExamples`) per `@api` name, and one
`<name>-metadata.yaml` (`APIMetadata`) when at least one of its operations
has a dispatcher. A single example needs none.

## What a tag cannot hold

Gherkin splits tags on whitespace and on `@`, and ` #` starts a comment. So a
tag argument holds no whitespace and no `@`. Text that needs them comes from
a table cell (`"<title>"`), or from a JSON escape: `\u0020` for a space,
`\u0040` for `@`.

## Example

Business text in French, tags in English:

```gherkin
# language: fr
@api({"name":"pastry","version":"2.0.0"})
@values({"customer":{"Claire":"c-042","Karim":"c-117"}})
Fonctionnalité: Commander une pâtisserie

  @post(/orders)
  @request({"headers":{"X-Customer":"<customer>"}})
  @request({"body":{"pastry":"<pastry>","quantity":"<qty:int>","currency":"EUR"}})
  Plan du Scénario: Un client commande
    Soit <customer> commande <qty> <pastry>
    Alors la commande répond <result>

    @status(201) @response({"body":{"id":"CMD-<number>","status":"<result>"}})
    Exemples: acceptées
      | customer | pastry       | qty | number | result  |
      | Claire   | Millefeuille | 2   | 0042   | CREATED |

    @status(422) @media(application/problem+json) @response({"body":{"title":"<result>"}})
    Exemples: refusées
      | customer | pastry       | qty | number | result            |
      | Karim    | Millefeuille | 0   |        | Quantité invalide |
```

## Not yet in the grammar

`@frequency` (AsyncAPI) comes with its example.
