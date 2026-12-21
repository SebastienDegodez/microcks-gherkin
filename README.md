**English** · [Français](README.fr.md)

# microcks-gherkin

[![CI](https://github.com/SebastienDegodez/microcks-gherkin/actions/workflows/ci.yml/badge.svg)](https://github.com/SebastienDegodez/microcks-gherkin/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-Apache--2.0-blue)](LICENSE)

**Your Gherkin scenarios are already your mocks.**

Tag the `.feature` files you already have, and get [Microcks](https://microcks.io)
`APIExamples` and `APIMetadata` out of them, without writing a line of YAML.

> **Early days.** `lint` and `generate` work for REST, AsyncAPI events,
> gRPC and GraphQL, checked in CI by importing the output into a real Microcks.

## You write

```gherkin
@api({"name":"pastry","version":"2.0.0"})
@values({"customer":{"Claire":"c-042"}})
Feature: Order a pastry

  @post(/orders)
  @request({"headers":{"X-Customer":"<customer>"}})
  @request({"body":{"pastry":"<pastry>","quantity":"<qty:int>"}})
  Scenario Outline: A customer orders
    Given <customer> orders <qty> <pastry>
    Then the order is <result>

    @example(order-accepted) @status(201)
    @response({"body":{"id":"CMD-<number>","status":"<result>"}})
    Examples:
      | customer | pastry       | qty | number | result  |
      | Claire   | Millefeuille | 2   | 0042   | CREATED |
```

## You get

```yaml
apiVersion: mocks.microcks.io/v1alpha1
kind: APIExamples
metadata:
  name: pastry
  version: 2.0.0
operations:
  POST /orders:
    order-accepted-1:
      request:
        headers:
          X-Customer: c-042
        body:
          pastry: Millefeuille
          quantity: 2
      response:
        status: "201"
        mediaType: application/json
        body:
          id: CMD-0042
          status: CREATED
```

…plus the `APIMetadata` that tells Microcks how to pick that response.

## Why

- **One source of truth.** The scenario your team reviews is the mock your
  consumers call.
- **Business words stay business words.** `Claire` in the table, `c-042` on
  the wire, thanks to `@values`.
- **Runs anywhere.** An npm package, no server, no platform. Cucumber and
  Reqnroll ignore the tags.
- **Checked before generated.** Every tag follows a published JSON schema;
  `lint` points at the exact line and column.

## Try it

```sh
npx @sebastiendegodez/microcks-gherkin lint features/
npx @sebastiendegodez/microcks-gherkin generate features/ --out mocks/
microcks import openapi.yaml:true,mocks/pastry-examples.yaml:false,mocks/pastry-metadata.yaml:false
```

`schema` prints the tag grammar as a JSON schema, for your editor or your agent.

## Tags at a glance

| Tag | Says |
|---|---|
| `@api({…})` | Microcks API name and version |
| `@get(/path)` `@post(/path)`… | The REST operation |
| `@send(op)` `@subscribe(channel)`… | The AsyncAPI operation |
| `@rpc(Method)` | The gRPC method |
| `@query(field)` `@mutation(field)` | The GraphQL operation |
| `@request({…})` `@response({…})` | Where each column goes |
| `@message({…})` | The event: headers and payload |
| `@status(422)` `@media(application/problem+json)` | Response shortcuts |
| `@values({…})` | Business word → API value |
| `@example(name)` `@dispatch({…})` `@no-example` | Naming, dispatching, skipping |

Tags of the same name merge, and the most precise one wins. Full grammar:
[docs/tags.md](docs/tags.md).

## Covered

| API | Status |
|---|---|
| REST (OpenAPI) | ready: examples by [path and query](examples/catalog-rest), [body](examples/pastry-rest), [script](examples/loyalty-rest) |
| AsyncAPI | ready: events over [WebSocket](examples/oven-websocket) and [Kafka](examples/orders-kafka) |
| GraphQL | ready: [queries and mutations](examples/pastry-graphql) |
| gRPC (.proto) | ready: examples by [body](examples/pastry-grpc) |

## For whom

- **Testers** who already write Gherkin and want mocks that match.
- **Developers** who want a faithful mock before the API exists.
- **Platform teams** running Microcks who want examples reviewed like code.

## License

[Apache-2.0](LICENSE)
