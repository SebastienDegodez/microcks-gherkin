@api({"name":"pastry-graphql","version":"1.0.0"})
Feature: Look at a pastry and order it over GraphQL
  Microcks answers a query or a mutation by its name. A scalar argument
  tells the examples apart (QUERY_ARGS); inside an input object, one of its
  values does (JSON_BODY on the variables).

  @query(pastry)
  @request({"body":{"query":"query($name:String!){pastry(name:$name){name,size,price}}"}})
  @request({"body":{"variables":{"name":"<pastry>"}}})
  @response({"body":{"data":{"pastry":{"name":"<pastry>","size":"<size>","price":"<price:number>"}}}})
  Scenario Outline: A customer looks at a pastry
    When a customer looks at the <pastry>
    Then the shop shows a <size> <pastry> at <price> euros

    @example(pastry)
    Examples:
      | pastry     | size | price |
      | Eclair     | M    | 2.5   |
      | Tartelette | L    | 3.2   |

  @mutation(orderPastry)
  @request({"body":{"query":"mutation($order:OrderInput!){orderPastry(order:$order){id,status}}"}})
  @request({"body":{"variables":{"order":{"pastry":"<pastry>","quantity":"<qty:int>"}}}})
  Scenario Outline: A customer orders a pastry
    When a customer orders <qty> <pastry>
    Then the shop answers <answer>

    @example(order-accepted)
    @response({"body":{"data":{"orderPastry":{"id":"CMD-<number>","status":"<answer>"}}}})
    Examples: accepted
      | pastry | qty | number | answer  |
      | Eclair | 2   | 0042   | CREATED |

    @example(order-refused)
    @response({"body":{"data":{"orderPastry":{"status":"<answer>"}}}})
    Examples: refused
      | pastry | qty | answer  |
      | Eclair | 0   | REFUSED |
