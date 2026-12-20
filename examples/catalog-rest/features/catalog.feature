@api({"name":"catalog","version":"1.0.0"})
Feature: Browse the pastry catalog
  The path and the query tell the examples apart, so Microcks dispatches
  on them (URI_PARTS, then URI_PARAMS).

  @get(/pastries/{name})
  @request({"path":{"name":"<pastry>"}})
  Scenario Outline: A customer looks at a pastry
    When a customer looks at the <pastry>
    Then the shop answers <answer>

    @example(pastry)
    @response({"body":{"name":"<pastry>","price":"<price:number>"}})
    Examples: on the shelf
      | pastry       | price | answer        |
      | Eclair       | 2.5   | with its price |
      | Millefeuille | 4.1   | with its price |

    @example(unknown-pastry) @status(404) @media(application/problem+json)
    @response({"body":{"title":"<answer>"}})
    Examples: not sold here
      | pastry    | answer         |
      | Croissant | No such pastry |

  @get(/pastries)
  @request({"query":{"size":"<size>"}})
  @response({"body":[{"name":"<pastry>","price":"<price:number>"}]})
  Scenario Outline: A customer lists the pastries of a size
    When a customer asks for the <size> pastries
    Then the shop shows the <pastry> at <price> euros

    @example(pastries)
    Examples:
      | size | pastry       | price |
      | S    | Eclair       | 2.5   |
      | L    | Millefeuille | 4.1   |
