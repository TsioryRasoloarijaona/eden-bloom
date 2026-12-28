# EBXV-10 · L1-01 · Base technique

_Validée le 28/12/2026, sans le déploiement._

**But** : une base saine où chaque ticket suivant peut ajouter ses tables, ses routes et ses écrans, avec des tests lancés à chaque
envoi de code.

**Cahier** : ARC-01 (base relationnelle, environnements).

**Déjà fait** : dépôt, NestJS, React, Prisma 7, Tailwind, connexion à `erp_dev`.

## Règles
| N° | Règle | Référence |
|---|---|---|
| R1 | Au démarrage, l'API contrôle sa configuration (`APP_ENV`, `DATABASE_URL`, `PORT`). Valeur absente ou invalide : elle refuse de démarrer et nomme la variable, sans jamais afficher sa valeur. | ARC-01, secrets hors code |
| R2 | `APP_ENV` vaut `developpement`, `test`, `recette` ou `production`. Chaque environnement a sa propre base. | ARC-01, environnements isolés |
| R3 | Les tests refusent de tourner sur une base dont le nom ne finit pas par `_test`. | ARC-01, environnements isolés |
| R4 | `GET /health` répond 200 si l'API et la base répondent, 503 si la base est injoignable. La réponse ne donne ni adresse, ni utilisateur, ni message technique. | ARC-01 |
| R5 | Toute évolution de la base passe par une migration versionnée. La CI les rejoue sur une base vide et échoue si le schéma et les migrations diffèrent. | ARC-01, migrations testées |
| R6 | La CI de l'API et celle du web sont séparées : chacune se lance si sa partie, ou un fichier commun, change. Types, règles de code, tests et compilation. | ARC-01, CI/CD |
| R7 | L'API publie son contrat OpenAPI ; le client du web en est généré. La CI échoue si le client n'est pas à jour. | STACK, lien écrans ↔ API |

## Routes et tables
- `GET /health` → `{ "statut": "ok", "base": "ok" }`, ou 503 avec `{ "statut": "indisponible", "base": "indisponible" }`,
  en moins de 10 secondes même si la base ne répond pas. Publique.
- Aucune table : les premières arrivent avec L1-02. La route d'exemple « Hello World! » disparaît.

## Écran
Une page provisoire qui appelle `/health` avec le client généré et affiche : chargement, « Système opérationnel », ou « Service
indisponible » avec un bouton pour réessayer. L1-09 la remplacera.

## Fichiers prévus
- `apps/api` : configuration, module santé, tests sur la vraie base `erp_test`.
- `packages/client` : client généré, jamais modifié à la main.
- `.github/workflows/api.yml` et `web.yml` : avec PostgreSQL 18 jetable pour l'API.

## Noms fixés (partagés par les tests et le code)
| Quoi | Où |
|---|---|
| Lecture de la configuration (R1, R2) | `apps/api/src/config.ts` : `lireConfig(env)` rend `{ appEnv, databaseUrl, port, webOrigin }` ou lève une erreur |
| Protection des tests (R3) | `apps/api/test/base-de-test.ts` : `urlBaseDeTest(databaseUrl)` rend l'adresse, ou lève une erreur sans l'afficher |
| Réglages communs de l'application | `apps/api/src/configurer-app.ts` : `configurerApp(app)`, appelé par `main.ts` et par les tests |
| Contrat (R7) | servi sur `/openapi.json`, écrit dans `packages/client/openapi.json` |
| Client (R7) | `packages/client/src/index.ts` : `creerClient(baseUrl)` ; types générés dans `src/schema.d.ts` |
| Commandes à la racine | `pnpm client:generer` ; `pnpm client:verifier` échoue si le client n'est pas à jour |
| Adresse de l'API pour le web | `VITE_API_URL`, par défaut `http://localhost:3100` ; l'API n'accepte que l'origine `WEB_ORIGIN`, par défaut `http://localhost:5180` en développement et en test, obligatoire ailleurs |

## Dépendances à ajouter
`zod`, `@nestjs/swagger` (API) ; `openapi-typescript`, `openapi-fetch` (client) ; `vitest`, `@testing-library/react`, `jsdom` (tests du
web).

## Exclu
- Déploiement sur Vercel et sur le VPS, bases de recette et de production, retour arrière, sauvegardes : reportés à la demande de
  l'utilisateur. Le code est prêt pour ces environnements, mais ils ne sont pas créés.
- Connexion et droits (L1-02, L1-03), menus et langues (L1-09), fichiers (L1-05), tâches de fond (L1-10).

## Décisions
1. Le ticket demande des environnements de recette et de production séparés. Le ferme-t-on sans le déploiement, qui aurait alors son
   propre ticket ? **Oui.**
2. Qui fusionne les PR ? **L'utilisateur**, une fois la CI verte.
3. L'API contrôle-t-elle que le nom de la base correspond à `APP_ENV` ? **Non** : seule la protection des tests (R3) regarde ce nom.
