Feature: Generate Microcks examples from tagged scenarios
  A tester runs generate on a folder of tagged .feature files and gets the
  APIExamples and APIMetadata files that Microcks imports.

  Scenario Outline: S1 Each example of the repository gives what its expected folder holds
    When the tester generates the examples of "examples/<example>/features"
    Then the generated files are the ones of "examples/<example>/expected"
    And the tool ends with exit code 0

    Examples: one example per dispatcher
      | example     |
      | pastry-rest |
      | catalog-rest |
      | loyalty-rest |

    Examples: events
      | example         |
      | oven-websocket  |
      | orders-kafka    |

    Examples: gRPC
      | example     |
      | pastry-grpc |

    Examples: GraphQL
      | example        |
      | pastry-graphql |

  Scenario: S2 Columns are named in the business language
    Given the feature file "commandes/commande.feature":
      """
      # language: fr
      @api({"name":"pastry","version":"2.0.0"})
      Fonctionnalité: Commander une pâtisserie

        @post(/orders) @status(201)
        @request({"body":{"pastry":"<pâtisserie>","quantity":"<quantité:int>"}})
        Plan du Scénario: Un client commande
          Soit un client qui commande <quantité> <pâtisserie>

          @example(commande)
          Exemples:
            | pâtisserie | quantité |
            | Éclair     | 3        |
      """
    When the tester generates the examples of the folder
    Then the example "commande-1" of "POST /orders" sends the body {"pastry":"Éclair","quantity":3}
    And the tool ends with exit code 0

  Scenario: S3 Nothing is generated while a tag is wrong
    Given the feature file "order.feature":
      """
      @api({"name":"pastry"})
      Feature: Order a pastry

        @post(/orders) @status(201)
        Scenario: A customer orders
          Given Claire orders a Millefeuille
      """
    When the tester generates the examples of the folder
    Then the tool reports "order.feature:1:1 @api: version is missing"
    And the tool says "1 problem(s) found, nothing generated."
    And no file is generated
    And the tool ends with exit code 1

  Scenario: S4 A scenario tagged @no-example gives no example
    Given the feature file "order.feature":
      """
      @api({"name":"pastry","version":"2.0.0"})
      Feature: Order a pastry

        @post(/orders) @status(201) @example(accepted)
        Scenario: A customer orders
          Given Claire orders a Millefeuille

        @post(/orders) @status(201) @no-example @smoke
        Scenario: A customer orders again
          Given Claire orders a Millefeuille again
      """
    When the tester generates the examples of the folder
    Then "POST /orders" has only the examples "accepted"
    And no "pastry-metadata.yaml" is generated

  Scenario: S5 Examples nothing tells apart get no dispatcher, and the tool says so
    Given the feature file "order.feature":
      """
      @api({"name":"pastry","version":"2.0.0"})
      Feature: Order a pastry

        @post(/orders) @request({"body":{"pastry":"Millefeuille"}})
        Scenario Outline: A customer orders
          Given a customer orders <how>

          @example(first) @status(201)
          Examples:
            | how     |
            | quickly |

          @example(second) @status(422)
          Examples:
            | how     |
            | slowly  |
      """
    When the tester generates the examples of the folder
    Then the tool warns "POST /orders: no request value tells first-1 and second-1 apart, so no dispatcher is set"
    And "POST /orders" has only the examples "first-1, second-1"
    And no "pastry-metadata.yaml" is generated
    And the tool ends with exit code 0

  Scenario: S6 Path and query parameters choose the dispatcher
    Given the feature file "catalog.feature":
      """
      @api({"name":"pastry","version":"2.0.0"})
      Feature: Browse pastries

        @get(/pastries/{name}) @request({"path":{"name":"<name>"}})
        @response({"body":{"name":"<name>"}})
        Scenario Outline: A customer looks at a pastry
          Given a customer looks at <name>

          Examples:
            | name    |
            | Eclair  |
            | Tartelette |

        @get(/pastries) @request({"query":{"size":"<size>"}})
        Scenario Outline: A customer lists pastries by size
          Given a customer lists the <size> pastries

          @example(list)
          Examples:
            | size |
            | S    |
            | L    |
      """
    When the tester generates the examples of the folder
    Then the example "A customer looks at a pastry-2" of "GET /pastries/{name}" is:
      """
      {"request":{"parameters":{"name":"Tartelette"}},
       "response":{"status":"200","mediaType":"application/json","body":{"name":"Tartelette"}}}
      """
    And the dispatcher of "GET /pastries/{name}" is "URI_PARTS" with the rules "name"
    And the dispatcher of "GET /pastries" is "URI_PARAMS" with the rules "size"
    And the example "list-1" of "GET /pastries" is:
      """
      {"request":{"parameters":{"size":"S"}},"response":{"status":"200"}}
      """

  Scenario: S7 Rules carry tags, the older @operation form still works, @dispatch wins
    Given the feature file "order.feature":
      """
      Feature: Order a pastry

        @api({"name":"pastry","version":"2.0.0"})
        Rule: Orders are sent by post

          Background:
            Given the shop is open

          @operation:POST_/orders @status(201)
          @request({"body":{"pastry":"<pastry>"}})
          @dispatch({"dispatcher":"SCRIPT","dispatcherRules":"return\u0020'first-1';"})
          Scenario Outline: A customer orders
            Given a customer orders a <pastry>

            @example(first)
            Examples:
              | pastry |
              | Eclair |
              | Chou   |
      """
    When the tester generates the examples of the folder
    Then "POST /orders" has only the examples "first-1, first-2"
    And the dispatcher of "POST /orders" is "SCRIPT" with the rules "return 'first-1';"

  Scenario: S8 Values are typed, translated and composed
    Given the feature file "order.feature":
      """
      @api({"name":"pastry","version":"2.0.0"})
      @values({"size":{"small":1,"large":3}})
      Feature: Order a pastry

        @post(/orders) @status(201)
        @request({"body":{"gift":"<gift:boolean>","price":"<price:number>","size":"<size>","ref":"<year>-<number>","tags":["<size>"]}})
        Scenario Outline: A customer orders
          Given a customer orders

          @example(order)
          Examples:
            | gift  | price | size  | year | number |
            | true  | 4.5   | large | 2026 | 0042   |
      """
    When the tester generates the examples of the folder
    Then the example "order-1" of "POST /orders" sends the body {"gift":true,"price":4.5,"size":3,"ref":"2026-0042","tags":[3]}

  Scenario Outline: S9 A scenario that cannot become an example is pointed at
    Given the feature file "order.feature":
      """
      <api>
      Feature: Order a pastry

        <operation> @request({"body":{"pastry":"<colour>"}})
        Scenario Outline: A customer orders
          Given a customer orders

          Examples:
            | pastry |
            | Eclair |
      """
    When the tester generates the examples of the folder
    Then the tool reports "order.feature:10:1 A customer orders-1: <problem>"
    And no file is generated
    And the tool ends with exit code 1

    Examples:
      | api                                       | operation      | problem                                                   |
      | @api({"name":"pastry","version":"2.0.0"}) | @post(/orders) | <colour> is not a column of the Examples table            |
      |                                           | @post(/orders) | no @api says which API this example belongs to            |
      | @api({"name":"pastry","version":"2.0.0"}) |                | no @get, @post, @send… says which operation this example exercises |

  Scenario: S10 Each API gets its own files, and the warning names every example
    Given the feature file "apis.feature":
      """
      Feature: Two APIs

        @api({"name":"pastry","version":"2.0.0"}) @get(/pastries)
        Scenario Outline: A customer lists pastries
          Given a customer lists pastries

          @example(list)
          Examples:
            | n |
            | 1 |
            | 2 |
            | 3 |

        @api({"name":"bakery","version":"1.0.0"}) @get(/bakeries)
        Scenario: A customer lists bakeries
          Given a customer lists bakeries
      """
    When the tester generates the examples of the folder
    Then the generated files are "bakery-examples.yaml, pastry-examples.yaml"
    And the tool warns "GET /pastries: no request value tells list-1, list-2 and list-3 apart, so no dispatcher is set"

  Scenario Outline: S11 Each HTTP verb tag names its operation
    Given the feature file "pastry.feature":
      """
      @api({"name":"pastry","version":"2.0.0"})
      Feature: Handle a pastry

        <tag>
        Scenario: A customer handles a pastry
          Given a customer handles a pastry
      """
    When the tester generates the examples of the folder
    Then "<operation>" has only the examples "A customer handles a pastry"

    Examples:
      | tag                       | operation              |
      | @get(/pastries/{name})    | GET /pastries/{name}   |
      | @post(/pastries)          | POST /pastries         |
      | @put(/pastries/{name})    | PUT /pastries/{name}   |
      | @patch(/pastries/{name})  | PATCH /pastries/{name} |
      | @delete(/pastries/{name}) | DELETE /pastries/{name} |
      | @head(/pastries)          | HEAD /pastries         |
      | @options(/pastries)       | OPTIONS /pastries      |

  Scenario: S12 A script combines the values when no single one tells the examples apart
    Given the feature file "order.feature":
      """
      @api({"name":"pastry","version":"2.0.0"}) @post(/orders)
      @request({"headers":{"X-Customer":"<customer>"},"query":{"shop":"<shop>"},"body":{"pastry":"<pastry>","box":{"size":"<size:int>"}}})
      Feature: Order a pastry

        Scenario Outline: A customer orders
          Given <customer> orders a <pastry>

          @example(order)
          Examples:
            | customer | shop  | pastry | size |
            | c-1      | lille | Eclair | 1    |
            | c-1      | lille | Chou   | 1    |
            | c-2      | lille | Eclair | 1    |
      """
    When the tester generates the examples of the folder
    Then the dispatcher of "POST /orders" is "JS" with the rules:
      """
      var body = {};
      try { body = JSON.parse(mockRequest.requestContent()); } catch (e) {}
      function header(name) { var values = mockRequest.getRequestHeader(name); return values.length > 0 ? values[0] : undefined; }
      function query(name) { var values = (mockRequest.getRequest().parameters || {})[name]; return values && values.length > 0 ? values[0] : undefined; }
      function field(path) { return path.reduce(function (node, key) { return node == null ? undefined : node[key]; }, body); }
      if (header("X-Customer") === "c-1" && field(["pastry"]) === "Eclair") return "order-1";
      if (header("X-Customer") === "c-1" && field(["pastry"]) === "Chou") return "order-2";
      if (header("X-Customer") === "c-2" && field(["pastry"]) === "Eclair") return "order-3";
      return "order-1";
      """

  Scenario Outline: S13 Each event tag names its operation, and the message is the event
    Given the feature file "oven.feature":
      """
      @api({"name":"oven","version":"1.0.0"})
      Feature: Announce a batch

        <tag> @message({"headers":{"shop":"lille"},"payload":{"pastry":"<pastry>"}})
        Scenario Outline: The oven announces a batch
          Given a batch of <pastry> is out

          @example(batch)
          Examples:
            | pastry    |
            | Croissant |
            | Eclair    |
      """
    When the tester generates the examples of the folder
    Then the example "batch-2" of "<operation>" is:
      """
      {"eventMessage":{"headers":{"shop":"lille"},"payload":{"pastry":"Eclair"}}}
      """
    And no "oven-metadata.yaml" is generated

    Examples:
      | tag                       | operation                 |
      | @send(announceBatch)      | SEND announceBatch        |
      | @receive(collectBatch)    | RECEIVE collectBatch      |
      | @subscribe(oven/batches)  | SUBSCRIBE oven/batches    |
      | @publish(oven/batches)    | PUBLISH oven/batches      |

  Scenario Outline: S14 An event and a request-response are not mixed up
    Given the feature file "oven.feature":
      """
      @api({"name":"oven","version":"1.0.0"})
      Feature: Announce a batch

        <operation> <tags>
        Scenario: The oven announces a batch
          Given a batch is out
      """
    When the tester generates the examples of the folder
    Then the tool reports "oven.feature:5:1 The oven announces a batch: <problem>"
    And no file is generated

    Examples:
      | operation            | tags                                       | problem                                                    |
      | @send(announceBatch) |                                            | no @message says what the event carries                    |
      | @send(announceBatch) | @message({"payload":{}}) @status(201)      | an event takes @message, not @request, @response or @status |
      | @post(/batches)      | @message({"payload":{}})                   | @message is for an event (@send, @subscribe…), not @post…  |

  Scenario: S15 An rpc names its operation as the .proto does, and exchanges bodies
    Given the feature file "pastry.feature":
      """
      @api({"name":"org.acme.pastry.v1.PastryService","version":"v1"})
      Feature: Order a pastry over gRPC

        @rpc(PlaceOrder)
        @request({"body":{"pastry":"<pastry>","quantity":"<qty:int>"}})
        @response({"body":{"id":"CMD-<number>"}})
        Scenario Outline: A customer orders
          Given a customer orders <qty> <pastry>

          @example(order)
          Examples:
            | pastry | qty | number |
            | Eclair | 2   | 0042   |
      """
    When the tester generates the examples of the folder
    Then the example "order-1" of "PlaceOrder" is:
      """
      {"request":{"body":{"pastry":"Eclair","quantity":2}},"response":{"body":{"id":"CMD-0042"}}}
      """
    And the tool ends with exit code 0

  Scenario Outline: S16 An rpc carries a body, nothing else
    Given the feature file "pastry.feature":
      """
      @api({"name":"org.acme.pastry.v1.PastryService","version":"v1"})
      Feature: Order a pastry over gRPC

        @rpc(PlaceOrder) <tags>
        Scenario: A customer orders
          Given a customer orders
      """
    When the tester generates the examples of the folder
    Then the tool reports "pastry.feature:5:1 A customer orders: an rpc takes only a body in @request and @response, no path, query, headers, @status or @media"
    And no file is generated

    Examples:
      | tags                                           |
      | @status(201)                                   |
      | @media(application/json)                       |
      | @request({"query":{"size":"S"}})               |
      | @request({"body":{},"path":{"name":"Eclair"}}) |
      | @request({"headers":{"X-Customer":"c-042"}})   |
      | @response({"headers":{"X-Trace":"t-1"}})       |

  Scenario Outline: S17 A GraphQL tag names its operation as the schema does, its variables choose the example
    Given the feature file "pastry.feature":
      """
      @api({"name":"pastry","version":"2.0.0"})
      Feature: Look at a pastry

        <tag> @request({"body":{"variables":{"name":"<name>"}}})
        @response({"body":{"data":{"<operation>":{"name":"<name>"}}}})
        Scenario Outline: A customer looks at a pastry
          Given a customer looks at the <name>

          @example(look)
          Examples:
            | name       |
            | Eclair     |
            | Tartelette |
      """
    When the tester generates the examples of the folder
    Then the example "look-2" of "<operation>" is:
      """
      {"request":{"body":{"variables":{"name":"Tartelette"}}},
       "response":{"status":"200","mediaType":"application/json","body":{"data":{"<operation>":{"name":"Tartelette"}}}}}
      """
    And the dispatcher of "<operation>" is "QUERY_ARGS" with the rules "name"

    Examples:
      | tag                    | operation   |
      | @query(pastry)         | pastry      |
      | @mutation(orderPastry) | orderPastry |

  Scenario: S18 GraphQL examples told apart only by a combination of values get no dispatcher
    Given the feature file "order.feature":
      """
      @api({"name":"pastry","version":"2.0.0"})
      Feature: Order a pastry

        @mutation(orderPastry)
        @request({"body":{"variables":{"order":{"pastry":"<pastry>","quantity":"<qty:int>"}}}})
        Scenario Outline: A customer orders
          Given a customer orders <qty> <pastry>

          @example(order)
          Examples:
            | pastry | qty |
            | Eclair | 1   |
            | Eclair | 2   |
            | Chou   | 1   |
      """
    When the tester generates the examples of the folder
    Then the tool warns "orderPastry: no request value tells order-1, order-2 and order-3 apart, so no dispatcher is set"
    And no "pastry-metadata.yaml" is generated
    And the tool ends with exit code 0

  Scenario Outline: S19 A GraphQL operation answers in its body only
    Given the feature file "pastry.feature":
      """
      @api({"name":"pastry","version":"2.0.0"})
      Feature: Look at a pastry

        @query(pastry) <tags>
        Scenario: A customer looks at a pastry
          Given a customer looks at a pastry
      """
    When the tester generates the examples of the folder
    Then the tool reports "pastry.feature:5:1 A customer looks at a pastry: <problem>"
    And no file is generated

    Examples:
      | tags                                      | problem                                                                         |
      | @status(201)                              | a GraphQL operation takes no path, query, @status or @media: all is in the body |
      | @media(application/graphql-response+json) | a GraphQL operation takes no path, query, @status or @media: all is in the body |
      | @request({"path":{"name":"Eclair"}})      | a GraphQL operation takes no path, query, @status or @media: all is in the body |
      | @request({"query":{"name":"Eclair"}})     | a GraphQL operation takes no path, query, @status or @media: all is in the body |
      | @message({"payload":{}})                  | @message is for an event (@send, @subscribe…), not @post…                       |
