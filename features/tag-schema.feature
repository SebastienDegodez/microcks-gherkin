Feature: Publish the tag grammar
  A tester tags Gherkin scenarios so that microcks-gherkin can turn them
  into Microcks examples. The grammar of those tags is published as a JSON
  schema, so that the tester, an editor or an agent can check a tag before
  anything is generated.

  A tag document holds one key per tag name, and the tag's argument as its
  value: @status(201) is {"status": 201}, @post(/orders) is {"post": "/orders"}.

  Scenario: S1 A tester prints the tag schema
    When the tester asks for the tag schema
    Then the tool prints the published tag schema
    And the tool ends with exit code 0

  Scenario Outline: S3 The schema accepts a well-formed tag
    Given the tag "<tag>" with the argument <argument>
    When the tag is checked against the published schema
    Then the schema accepts it

    Examples: API and operation
      | tag       | argument                              |
      | api       | {"name":"pastry","version":"2.0.0"}   |
      | get       | "/pastries/{name}"                    |
      | post      | "/orders"                             |
      | put       | "/orders/{id}"                        |
      | patch     | "/orders/{id}"                        |
      | delete    | "/orders/{id}"                        |
      | operation | "POST_/orders"                        |
      | send      | "announceBatch"                       |
      | receive   | "collectBatch"                        |
      | subscribe | "oven/batches"                        |
      | publish   | "oven/batches"                        |
      | rpc       | "PlaceOrder"                          |
      | query     | "allPastries"                         |
      | mutation  | "orderPastry"                         |

    Examples: Request and response templates
      | tag      | argument                                                                   |
      | request  | {"path":{"id":"<id>"},"query":{"size":"<size>"},"headers":{"X-Customer":"<customer>"}} |
      | request  | {"body":{"pastry":"<pastry>","quantity":"<qty:int>","currency":"EUR"}}     |
      | response | {"status":201,"mediaType":"application/json","body":{"id":"CMD-<number>"}} |
      | response | {"status":"<code:int>"}                                                    |
      | status   | 422                                                                        |
      | media    | "application/problem+json"                                                 |
      | message  | {"headers":{"shop":"<shop>"},"payload":{"pastry":"<pastry>"}}              |

    Examples: Values, naming and dispatching
      | tag        | argument                                               |
      | values     | {"customer":{"Claire":"c-042","Karim":"c-117"}}        |
      | example    | "order-accepted"                                       |
      | dispatch   | {"dispatcher":"JSON_BODY","dispatcherRules":"/pastry"} |
      | no-example | true                                                   |

  Scenario Outline: S4 The schema refuses a malformed tag
    Given the tag "<tag>" with the argument <argument>
    When the tag is checked against the published schema
    Then the schema refuses it

    Examples:
      | tag      | argument                                        | why                          |
      | reponse  | {"status":201}                                  | unknown tag                  |
      | api      | {"name":"pastry"}                               | version is missing           |
      | post     | "orders"                                        | a path starts with a slash   |
      | request  | {"payload":{"pastry":"<pastry>"}}               | requests have no payload key |
      | response | {"status":99}                                   | not an HTTP status           |
      | status   | 600                                             | not an HTTP status           |
      | example  | "order accepted"                                | a tag has no whitespace      |
      | dispatch | {"dispatcher":"BODY"}                           | not a Microcks dispatcher    |
      | values   | {"customer":"c-042"}                            | a translation is a table     |
      | message  | {"body":{"pastry":"Eclair"}}                    | an event has a payload       |
      | send     | "announce batch"                                | a tag has no whitespace      |
      | rpc      | "PastryService/PlaceOrder"                      | a method name, not a path    |
      | rpc      | "Place Order"                                   | a tag has no whitespace      |
      | query    | "pastry(name)"                                  | a GraphQL field name only    |
      | mutation | "order-pastry"                                  | not a GraphQL name           |
