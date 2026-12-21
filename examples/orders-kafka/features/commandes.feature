# language: fr
@api({"name":"orders","version":"1.0.0"})
@values({"boutique":{"Lille":"lille-01","Paris":"paris-02"}})
Fonctionnalité: Publier chaque commande prise en boutique
  Microcks publie chaque exemple sur un topic Kafka.

  @subscribe(orders/placed)
  @message({"headers":{"shop":"<boutique>"}})
  @message({"payload":{"pastry":"<pâtisserie>","quantity":"<quantité:int>"}})
  Plan du Scénario: Une boutique prend une commande
    Soit la boutique de <boutique> prend une commande de <quantité> <pâtisserie>
    Alors la commande est publiée

    @example(commande)
    Exemples:
      | boutique | pâtisserie   | quantité |
      | Lille    | Eclair       | 2        |
      | Paris    | Millefeuille | 6        |
