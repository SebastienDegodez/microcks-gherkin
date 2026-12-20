# language: fr
@api({"name":"org.acme.pastry.v1.PastryService","version":"v1"})
Fonctionnalité: Commander une pâtisserie par gRPC
  Microcks nomme le service d'après le package et le service du .proto,
  et la version d'après le dernier segment du package.

  @rpc(PlaceOrder)
  @request({"body":{"pastry":"<pâtisserie>","quantity":"<quantité:int>"}})
  @response({"body":{"id":"CMD-<numéro>","status":"<résultat>"}})
  Plan du Scénario: Un client commande
    Soit un client commande <quantité> <pâtisserie>
    Alors la commande répond <résultat>

    @example(commande)
    Exemples:
      | pâtisserie   | quantité | numéro | résultat |
      | Millefeuille | 2        | 0042   | CREATED  |
      | Éclair       | 12       | 0043   | REJECTED |
