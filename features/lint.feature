Feature: Check the tags before generating
  A tester runs lint on a folder of .feature files. Every tag that belongs
  to microcks-gherkin is checked against the published tag schema; the
  team's own tags are left alone. Each problem names its file, line and
  column.

  Scenario: S1 Well-tagged features pass
    Given the feature file "order.feature":
      """
      @api({"name":"pastry","version":"2.0.0"}) @smoke
      Feature: Order a pastry

        Background:
          Given the shop is open

        @post(/orders) @status(201) @wip
        Scenario: A customer orders
          Given Claire orders a Millefeuille

        @no-example
        Scenario: A customer orders nothing
          Given Claire orders nothing
      """
    And the feature file "draft.feature":
      """
      # Nothing written yet
      """
    When the tester lints the folder
    Then the tool says "No problem found."
    And the tool ends with exit code 0

  Scenario: S2 A mistyped tag is pointed at, with a suggestion
    Given the feature file "order.feature":
      """
      Feature: Order a pastry

        @post(/orders) @reponse({"status":201})
        Scenario: A customer orders
          Given Claire orders a Millefeuille
      """
    When the tester lints the folder
    Then the tool reports "order.feature:3:18 @reponse is not a microcks-gherkin tag, did you mean @response?"
    And the tool says "1 problem(s) found."
    And the tool ends with exit code 1

  Scenario: S3 An argument that is not JSON is pointed at
    Given the feature file "order.feature":
      """
      Feature: Order a pastry

        @post(/orders) @request({"body":{"pastry":"<pastry>"})
        Scenario: A customer orders
          Given Claire orders a Millefeuille
      """
    When the tester lints the folder
    Then the tool reports "order.feature:3:18 @request: the argument is not valid JSON"
    And the tool ends with exit code 1

  Scenario: S4 An argument the schema refuses is pointed at
    Given the feature file "order.feature":
      """
      @api({"name":"pastry"})
      Feature: Order a pastry

        @post(/orders) @status(600)
        Scenario: A customer orders
          Given Claire orders a Millefeuille
      """
    When the tester lints the folder
    Then the tool reports "order.feature:1:1 @api: version is missing"
    And the tool reports "order.feature:4:18 @status: 600 is not an HTTP status"
    And the tool ends with exit code 1

  Scenario Outline: S5 Each kind of problem gets its own words
    Given the feature file "orders/order.feature":
      """
      Feature: Order a pastry

        <tag>
        Scenario: A customer orders
          Given Claire orders a Millefeuille
      """
    When the tester lints the folder
    Then the tool reports "orders/order.feature:3:3 <problem>"
    And the tool ends with exit code 1

    Examples:
      | tag                                    | problem                                         |
      | @colour(blue)                          | @colour is not a microcks-gherkin tag           |
      | @values({"customer":})                 | @values: the argument is not valid JSON         |
      | @status(abc)                           | @status: abc is not an HTTP status              |
      | @response({"status":99})               | @response: 99 is not an HTTP status             |
      | @request({"payload":{}})               | @request: payload is not allowed                |
      | @request({"path":{"id":{"a":1}}})      | @request: path.id must be string                |
      | @dispatch({"rules":"x"})               | @dispatch: dispatcher is missing                |

  Scenario: S6 A file that is not Gherkin is pointed at
    Given the feature file "broken.feature":
      """
      Given a step before any feature
      Feature: Order a pastry
      """
    When the tester lints the folder
    Then the tool says "broken.feature:1:1 not valid Gherkin"
    And the tool ends with exit code 1
