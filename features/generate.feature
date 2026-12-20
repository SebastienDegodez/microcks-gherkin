Feature: Generate Microcks examples from tagged scenarios
  A tester runs generate on a folder of tagged .feature files and gets the
  APIExamples and APIMetadata files that Microcks imports.

  Scenario: S1 The Pastry example gives what its expected folder holds
    When the tester generates the examples of "examples/pastry-rest/features"
    Then the generated "pastry-examples.yaml" says the same as "examples/pastry-rest/expected/pastry-examples.yaml"
    And the generated "pastry-metadata.yaml" says the same as "examples/pastry-rest/expected/pastry-metadata.yaml"
    And the tool ends with exit code 0

  Scenario: S2 Columns are named in the business language
    Given the feature file "commande.feature":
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

        @post(/orders) @status(201) @no-example
        Scenario: A customer orders again
          Given Claire orders a Millefeuille again
      """
    When the tester generates the examples of the folder
    Then "POST /orders" has only the examples "accepted"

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
    And no "pastry-metadata.yaml" is generated
    And the tool ends with exit code 0
