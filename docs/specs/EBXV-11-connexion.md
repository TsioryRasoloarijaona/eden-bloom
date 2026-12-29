# EBXV-11 · L1-02 · Sociétés, utilisateurs, connexion renforcée

_Validée le 28/12/2026._

**But** : chaque personne a son compte, rattaché à Eden Bloom, à Veggie X ou aux deux, et se connecte de façon sûre.

**Cahier** : ORG-03, SEC-01, §14 (`company`, `user`, `membership`), ARC-02.

## Règles
| N° | Règle | Référence |
|---|---|---|
| R1 | Deux sociétés existent dès l'installation : Eden Bloom (Maroc) et Veggie X (Espagne). On ne peut ni en créer ni en supprimer. | ORG-03 |
| R2 | Un utilisateur actif appartient à une ou deux sociétés, jamais zéro, jamais deux fois à la même. | §14, ticket |
| R3 | Toute route exige une connexion (401), sauf `/health`, `/openapi.json`, la connexion et l'activation. | SEC-01 |
| R4 | Seul un administrateur gère les comptes ; les autres reçoivent 403, même en appelant l'API directement. | §16, SEC-01 |
| R5 | L'administrateur crée le compte sans mot de passe. L'ERP lui donne un lien d'activation à transmettre, valable 24 h et une seule fois. Le même lien sert en cas de mot de passe oublié. | proposé |
| R6 | Mot de passe de 12 caractères au moins, stocké haché. | SEC-01 |
| R7 | Un compte **sensible** doit donner en plus un code à 6 chiffres de son téléphone. Tant que ce n'est pas configuré, il n'accède à rien d'autre. Un administrateur est toujours sensible. | SEC-01 |
| R8 | Un code ne sert qu'une fois. Dix codes de secours, à usage unique, sont montrés une seule fois. | SEC-01 |
| R9 | Mauvais e-mail, mauvais mot de passe ou compte désactivé : même message. Après 5 échecs en 15 minutes, attente obligatoire. | SEC-01 |
| R10 | Désactiver un compte, changer son mot de passe ou réinitialiser son code ferme aussitôt toutes ses sessions. Un compte ne se supprime pas. | SEC-01, ORG-03 |
| R11 | Session fermée après 8 h sans activité et, dans tous les cas, après 7 jours. | proposé |
| R12 | Une personne des deux sociétés choisit sa société active et peut en changer. Le serveur refuse une société qui n'est pas la sienne. | SEC-01 |
| R13 | Il reste toujours au moins un administrateur actif et déjà activé. | proposé |

## Tables
- `societe` : code (`EB`, `VX`), nom, pays, fuseau horaire.
- `utilisateur` : e-mail unique (sans tenir compte des majuscules), nom, mot de passe haché, actif, administrateur, sensible, version.
- `appartenance` : utilisateur, société ; unique ensemble.
- Techniques : sessions, liens d'activation (hachés), secret du code (chiffré), codes de secours (hachés).

UUID, dates et auteur sur les trois premières (ARC-02).

## Routes
| Route | Accès |
|---|---|
| `POST /connexion`, `/connexion/code`, `/activation` | publique |
| `POST /deconnexion`, `GET /moi`, `PUT /moi/societe`, `POST /moi/code…` | connecté |
| `GET /societes` ; `GET`, `POST /utilisateurs` ; `GET`, `PATCH /utilisateurs/:id` | administrateur |
| `POST /utilisateurs/:id/lien`, `/utilisateurs/:id/reinitialiser-code` | administrateur |

`pnpm admin:creer <e-mail> <nom>` crée le premier administrateur et affiche son lien.

## Écrans (ordinateur et téléphone)
Connexion ; code à 6 chiffres ; activation du compte ; configuration du code (QR et codes de secours) ; choix de la société ;
accueil provisoire ; liste et fiche des utilisateurs.

## Technique
- Paquet officiel `@nestjs/authentication` : cookie inaccessible au JavaScript, session en base (donc révocable), code TOTP.
- `@nestjs/throttler` pour R9 ; `qrcode` et `react-router` pour le web.
- En production, web et API sur le même domaine, sinon le cookie est bloqué.

## Exclu
- Rôles métier, sites, prix confidentiels : L1-03, qui reliera les rôles aux comptes sensibles.
- Historique non effaçable : L1-04. Menus et espagnol : L1-09. Envoi des liens par e-mail : L1-10.
- Accès des chauffeurs et clients (liens de mission).

## Décisions
1. Comptes sensibles : administrateurs, direction, finance. Jusqu'aux rôles (L1-03), l'administrateur coche « sensible ».
2. L'administrateur transmet lui-même le lien d'activation, jusqu'aux e-mails de L1-10.

## Noms fixés (partagés par les tests et le code)
| Requête | Réponse |
|---|---|
| `POST /connexion` `{email, motDePasse}` | 200 `{etape}` : `connecte`, `code` ou `configurer-code` ; 401 ; 429 |
| `POST /connexion/code` `{code}` (6 chiffres ou secours) | 200 `{etape: "connecte"}` ; 401 ; 429 |
| `POST /activation` `{jeton, motDePasse}` | 204, sans connecter ; 400 si jeton ou mot de passe refusé |
| `POST /deconnexion` | 204 |
| `GET /moi` | `{id, email, nom, administrateur, sensible, etape, societes: [{code, nom}], societeActive}` ; `societeActive` vaut `null` tant qu'une personne des deux sociétés n'a pas choisi |
| `PUT /moi/societe` `{code}` | 200, comme `GET /moi` ; 403 |
| `POST /moi/code/preparer` | 200 `{secret, uri}` ; 409 si déjà configuré |
| `POST /moi/code/confirmer` `{code}` | 200 `{codesSecours}` ; 400 |
| `GET /societes` | `[{id, code, nom, pays, fuseauHoraire}]` |
| `GET /utilisateurs`, `GET`/`PATCH /utilisateurs/:id` | `{id, email, nom, actif, administrateur, sensible, codeConfigure, societes: ["EB"], version}` (liste : tableau) |
| `POST /utilisateurs` `{email, nom, societes, administrateur, sensible}` | 201 `{utilisateur, lienActivation, expireLe}` ; 409 si e-mail pris |
| `PATCH /utilisateurs/:id` `{version, …champs changés}` | 409 si version dépassée ou dernier administrateur |
| `POST /utilisateurs/:id/lien` | 200 `{lienActivation, expireLe}` ; annule le lien précédent |
| `POST /utilisateurs/:id/reinitialiser-code` | 204 |

- Saisie invalide : 400. Identifiant inconnu : 404. À l'étape `configurer-code`, seuls `/moi`, `/moi/code…` et `/deconnexion` répondent ; le reste, 403.
- Lien : `<WEB_ORIGIN>/activation#jeton=…` (`#` : absent des journaux).
- `CLE_CHIFFREMENT` : 32 octets en base64, lue par `lireConfig` sous le nom `cleChiffrement`.
- `societeActive` : le code. `pays` : `MA`, `ES`. `GET /moi` à l'étape `code` : 401.
- R9 compte par e-mail **et** adresse réseau, pour ne pas bloquer tout un bureau.
- `admin:creer` : deux sociétés ; possible même s'il existe déjà un administrateur (secours).
- Pages : `/connexion`, `/activation`, `/code`, `/societe`, `/`, `/utilisateurs`, `/utilisateurs/:id`.
