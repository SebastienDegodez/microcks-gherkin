# Architecture

```text
.feature files ──► read tags ──► merge per example ──► resolve the Examples rows ──► APIExamples
  (Gherkin)        (lint)        (Examples > Scenario      (constants, <column>,        + APIMetadata
                                   > Rule > Feature)         translations, types)        (dispatcher)
```

## Slices

One folder per command under `src/`: `tag-schema/`, `lint/`, `generate/`.
A slice never imports another one; what they share (reading `.feature`
files, parsing and checking tags, diagnostics) lives in `src/shared/`.
`src/cli/` only routes a command to its slice.

## Choices that shape the tool

**The tags carry the whole mapping.** Everything `generate` needs is read
from English tags in the `.feature` files, with a JSON argument where a
structure is needed. There is no side file: the scenario and its mock are
reviewed together, and any team that writes Gherkin can use the tool.
Test runners ignore tags they don't know, so tags never change a test run.

- Rejected: a side mapping file (it drifts from the scenarios), reading
  `Then` steps with patterns (wording varies by team and language), one tag
  per field such as `@body.pastry(...)` (an ad hoc path syntax where JSON
  already has a schema language).

**Tags of the same name merge into one JSON.** Objects merge key by key,
every other value (arrays too) is replaced. The most precise level wins
(`Examples` > `Scenario` > `Rule` > `Feature`), and the last tag written
wins within a level. A long JSON can thus be split into short tags.

**Gherkin limits what a tag holds.** No whitespace, no `@`, and ` #` starts
a comment: such text comes from a table cell or a JSON escape (`\u0020`).
A tag reaches an `Examples` block, never a single row.

**The grammar is published.** [docs/tags.md](docs/tags.md) for people,
[schemas/tags.schema.json](schemas/tags.schema.json) for editors and agents;
`lint` checks tags against that schema.

**The tool never invents.** A value comes from the tags or a table cell. A
dispatcher is deduced only from what tells the examples apart (for REST
and gRPC: path, then query, then one body value, then a script that
combines headers, query and body values); when nothing does, `generate`
warns and sets none.

**An event is a message, not an exchange.** `@send`, `@subscribe`… name
the operation as Microcks does (`SEND announceBatch`, `SUBSCRIBE
orders/placed`) and `@message` gives headers and payload. Events get no
dispatcher: Microcks publishes each one in turn.

**An rpc is a pair of messages.** `@rpc(PlaceOrder)` names the method as
Microcks does, without the service, which `@api` already names. The request
and the response are JSON bodies and nothing else: the dispatcher is deduced
from the request body as for REST.

- Rejected: reading `@status` as a gRPC status code (`5` is `NOT_FOUND` in
  gRPC, an invalid HTTP status in the grammar), and passing headers as gRPC
  metadata: neither is written as a business rule yet.

**A GraphQL operation is its field, an example its variables.** `@query`
and `@mutation` name the field as Microcks does (`pastry`, `orderPastry`).
`@request` and `@response` keep the body Microcks stores: `query` and
`variables`, then `data`. The variables tell the examples apart: by the
scalar ones (`QUERY_ARGS`), else by one value inside them (`JSON_BODY`).

- Rejected: building the query from the response fields (a query no client
  wrote), a script dispatcher (Microcks hands a script the whole HTTP body,
  not the variables), `@status` and `@media` (Microcks answers 200 in JSON).

**Each dispatcher, event protocol and API kind has its example.**
`examples/` holds one folder per case, files only: the contract, the `.feature` files and an `expected/` folder
written by hand. The tests compare `generate` with `expected/`, and the CI
imports the output into a real Microcks, replays every request and listens
to every event (WebSocket, Kafka), over HTTP, gRPC and GraphQL.
