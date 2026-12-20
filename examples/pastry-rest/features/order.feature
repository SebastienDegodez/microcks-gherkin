# language: fr
@api({"name":"pastry","version":"2.0.0"})
@values({"customer":{"Claire":"c-042","Karim":"c-117"}})
Fonctionnalité: Commander une pâtisserie

  @post(/orders)
  @request({"headers":{"X-Customer":"<customer>"}})
  @request({"body":{"pastry":"<pastry>","quantity":"<qty:int>"}})
  Plan du Scénario: Un client commande
    Soit <customer> commande <qty> <pastry>
    Alors la commande répond <result>

    @example(order-accepted) @status(201)
    @response({"body":{"id":"CMD-<number>","status":"<result>"}})
    Exemples: acceptées
      | customer | pastry       | qty | number | result  |
      | Claire   | Millefeuille | 2   | 0042   | CREATED |

    @example(order-refused) @status(422) @media(application/problem+json)
    @response({"body":{"title":"<result>"}})
    Exemples: refusées
      | customer | pastry       | qty | number | result            |
      | Karim    | Millefeuille | 0   |        | Quantité invalide |
