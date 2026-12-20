# language: fr
@api({"name":"loyalty","version":"1.0.0"})
@values({"client":{"Claire":"c-042","Karim":"c-117"}})
Fonctionnalité: Faire un devis selon la fidélité du client
  Ni le client, ni la boutique, ni la pâtisserie seuls ne distinguent les
  devis : Microcks les choisit par un script (JS) qui combine les trois.

  @post(/quotes)
  @request({"headers":{"X-Customer":"<client>"},"query":{"shop":"<boutique>"},"body":{"pastry":"<pâtisserie>"}})
  @response({"body":{"pastry":"<pâtisserie>","price":"<prix:number>"}})
  Plan du Scénario: Un client demande un devis
    Soit <client> demande à <boutique> le prix d'un <pâtisserie>
    Alors le devis annonce <prix> euros

    @example(devis)
    Exemples:
      | client | boutique | pâtisserie | prix |
      | Claire | lille    | Eclair     | 2.0  |
      | Claire | lille    | Chou       | 1.6  |
      | Karim  | lille    | Eclair     | 2.5  |
      | Claire | paris    | Eclair     | 2.2  |
