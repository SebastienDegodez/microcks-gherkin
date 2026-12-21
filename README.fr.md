[English](README.md) · **Français**

# microcks-gherkin

[![CI](https://github.com/SebastienDegodez/microcks-gherkin/actions/workflows/ci.yml/badge.svg)](https://github.com/SebastienDegodez/microcks-gherkin/actions/workflows/ci.yml)
[![Licence](https://img.shields.io/badge/licence-Apache--2.0-blue)](LICENSE)

**Vos scénarios Gherkin sont déjà vos mocks.**

Taguez les `.feature` que vous avez déjà, et obtenez les `APIExamples` et
`APIMetadata` de [Microcks](https://microcks.io), sans écrire une ligne de YAML.

> **Tout début.** `lint` et `generate` marchent pour le REST, les événements
> AsyncAPI, gRPC et GraphQL, vérifiés en CI en important le résultat dans un vrai Microcks.

## Vous écrivez

```gherkin
# language: fr
@api({"name":"pastry","version":"2.0.0"})
@values({"customer":{"Claire":"c-042"}})
Fonctionnalité: Commander une pâtisserie

  @post(/orders)
  @request({"headers":{"X-Customer":"<customer>"}})
  @request({"body":{"pastry":"<pastry>","quantity":"<qty:int>"}})
  Plan du Scénario: Un client commande
    Soit <customer> commande <qty> <pastry>
    Alors la commande est <result>

    @example(order-accepted) @status(201)
    @response({"body":{"id":"CMD-<number>","status":"<result>"}})
    Exemples:
      | customer | pastry       | qty | number | result  |
      | Claire   | Millefeuille | 2   | 0042   | CREATED |
```

## Vous obtenez

```yaml
apiVersion: mocks.microcks.io/v1alpha1
kind: APIExamples
metadata:
  name: pastry
  version: 2.0.0
operations:
  POST /orders:
    order-accepted-1:
      request:
        headers:
          X-Customer: c-042
        body:
          pastry: Millefeuille
          quantity: 2
      response:
        status: "201"
        mediaType: application/json
        body:
          id: CMD-0042
          status: CREATED
```

…et l'`APIMetadata` qui dit à Microcks comment choisir cette réponse.

## Pourquoi

- **Une seule source de vérité.** Le scénario que l'équipe relit est le mock
  qu'appellent les consommateurs.
- **Le métier garde ses mots.** `Claire` dans le tableau, `c-042` sur le
  réseau, grâce à `@values`.
- **Fonctionne partout.** Un paquet npm, sans serveur ni plateforme. Cucumber
  et Reqnroll ignorent ces tags.
- **Vérifié avant d'être généré.** Chaque tag suit un schéma JSON publié ;
  `lint` montre la ligne et la colonne exactes.

## Essayer

```sh
npx @sebastiendegodez/microcks-gherkin lint features/
npx @sebastiendegodez/microcks-gherkin generate features/ --out mocks/
microcks import openapi.yaml:true,mocks/pastry-examples.yaml:false,mocks/pastry-metadata.yaml:false
```

`schema` affiche la grammaire des tags en schéma JSON, pour votre éditeur ou votre agent.

## Les tags en bref

| Tag | Dit |
|---|---|
| `@api({…})` | Nom et version de l'API Microcks |
| `@get(/chemin)` `@post(/chemin)`… | L'opération REST |
| `@send(op)` `@subscribe(canal)`… | L'opération AsyncAPI |
| `@rpc(Méthode)` | La méthode gRPC |
| `@query(champ)` `@mutation(champ)` | L'opération GraphQL |
| `@request({…})` `@response({…})` | Où va chaque colonne |
| `@message({…})` | L'événement : en-têtes et contenu |
| `@status(422)` `@media(application/problem+json)` | Raccourcis de réponse |
| `@values({…})` | Mot métier → valeur d'API |
| `@example(nom)` `@dispatch({…})` `@no-example` | Nommer, aiguiller, exclure |

Les tags de même nom se complètent, et le plus précis gagne. Grammaire
complète (en anglais) : [docs/tags.md](docs/tags.md).

## Couvert

| API | État |
|---|---|
| REST (OpenAPI) | prêt : exemples par [chemin et query](examples/catalog-rest), [corps](examples/pastry-rest), [script](examples/loyalty-rest) |
| AsyncAPI | prêt : événements sur [WebSocket](examples/oven-websocket) et [Kafka](examples/orders-kafka) |
| GraphQL | prêt : [requêtes et mutations](examples/pastry-graphql) |
| gRPC (.proto) | prêt : exemples par [corps](examples/pastry-grpc) |

## Pour qui

- **Les testeurs** qui écrivent déjà du Gherkin et veulent des mocks fidèles.
- **Les développeurs** qui veulent un mock fidèle avant que l'API existe.
- **Les équipes plateforme** Microcks qui veulent des exemples relus comme du code.

## Licence

[Apache-2.0](LICENSE)
