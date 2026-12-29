# EBXV-12 · L1-03 · Rôles et cloisonnement, prix confidentiels compris

_Validée le 29/12/2026._

**But** : chacun ne voit et ne fait que ce que son rôle permet, contrôlé par le serveur.

**Cahier** : §1, §14, §16, SEC-01, SYNC-03, T08.

## Règles
| N° | Règle | Référence |
|---|---|---|
| R1 | Un rôle se donne **dans une société**. Une personne peut en avoir plusieurs ; ses droits s'additionnent dans cette société, jamais d'une société à l'autre. | §14, §16 |
| R2 | Eden Bloom : achats, station, qualité, logistique (export), finance. Veggie X : commercial, logistique (import), finance. Un rôle d'une autre société est refusé (400). | §1, §16 |
| R3 | Direction : lecture des deux sociétés, vue consolidée, aucune modification. Ce rôle exige d'appartenir aux deux. | §1, §16 |
| R4 | Sans rôle, aucun droit métier. Être administrateur n'en donne aucun non plus. | §16 |
| R5 | Les droits valent pour la société active. Seule la direction lit les deux à la fois. | SEC-01 |
| R6 | Trois prix distincts, visibles selon le tableau ci-dessous. | SYNC-03, T08 |
| R7 | Un prix interdit est **absent** de la réponse, ni vide ni à zéro. Même règle pour les listes, tris, filtres, exports et messages d'erreur. | T08 |
| R8 | Pièce d'une autre société : 404, comme si elle n'existait pas. Action non permise par le rôle : 403. | SEC-01 (IDOR) |
| R9 | Une route métier qui ne déclare pas son droit est refusée à tous. Un test parcourt toutes les routes. | SEC-01 |
| R10 | Un rôle retiré cesse d'agir à la requête suivante, sans reconnexion. | SEC-01 |
| R11 | Direction et finance sont toujours des comptes sensibles (code du téléphone). | décidé en L1-02 |
| R12 | Libérer un lot est réservé au rôle qualité ; ni la direction ni l'administrateur ne le peuvent. Direction et Qualité ne se cumulent pas. | §16 |

## Qui voit quel prix
| Rôle | Producteur | Entre sociétés | Client final |
|---|---|---|---|
| Direction | oui | oui | oui |
| Achats EB | oui | non | **non** |
| Finance EB | oui | oui | non |
| Logistique EB | non | oui (facture export) | non |
| Station, qualité | non | non | non |
| Commercial VX | **non** | oui | oui |
| Finance VX | non | oui | oui |
| Logistique VX | non | non | non |

En gras : écrit dans le cahier.

## Tables
- `role_attribue` : appartenance, rôle ; unique ensemble. Retirer une société retire ses rôles.

## Routes
- `GET /moi` : ajoute `droits`, calculés par le serveur pour la société active.
- `GET`, `POST`, `PATCH /utilisateurs` : ajoutent `roles: [{societe, role}]`, vide si absent. Réservé à l'administrateur.

Prix et commandes n'existent pas encore : ce ticket livre le mécanisme, testé sur des routes d'essai réservées aux tests.

## Écrans
Fiche et création d'un compte : rôles sous chaque société cochée ; « Direction » à part, qui coche les deux. Liste : colonne et filtre par rôle.

## Exclu
- Limite par site (SEC-01, §14) : L1-08, avec la table des sites.
- Menus par rôle, espagnol : L1-09. Trace des changements de rôle : L1-04.
- Chauffeur (T08) : lot 6. Portail client : P2.
- Séparation validation, émission et paiement : avec chaque module.

## Décisions (utilisateur, 29/12/2026)
- Les achats Eden Bloom ne voient pas le prix de vente à Veggie X.
- Pas d'autorisation spéciale ouvrant le coût producteur à un commercial : à décider plus tard.
- Direction + Qualité sur la même personne : interdit.

## Noms fixés (partagés par les tests et le code)
- Rôles : EB `achats`, `station`, `qualite`, `logistique`, `finance` ; VX `commercial`, `logistique`, `finance` ; `direction` partout.
- `roles` : `[{societe: "EB", role: "achats"}]`, trié par société puis par rôle. `direction` s'envoie et se lit pour EB **et** VX.
  400 si doublon, rôle d'une autre société, société absente du compte après la modification, direction dans une seule société, ou direction avec qualité.
- `PATCH` avec `roles` : remplace tous les rôles. Avec `societes` sans `roles` : les rôles de la société retirée partent, et la
  direction avec eux. Sans `societes` ni `roles` : rien ne change. Mêmes règles de version (409) et d'auteur qu'en L1-02.
- R11 : `sensible: false` avec finance ou direction est corrigé en `true`, comme pour un administrateur ; rôle retiré, il reste `true` tant qu'on ne le décoche pas.
- Droits : `prix-producteur`, `prix-intersocietes`, `prix-client`, `liberer-lot`, `vue-consolidee`.
- `GET /moi`, `PUT /moi/societe` : `droits`, tableau trié ; vide sans société active et avant l'étape `connecte`.
- `src/droits/droits.ts` : `droitsDe(roles, societe)` rend les droits triés pour cette société ; jamais `liberer-lot` si un rôle direction est présent. `DROITS_DE_LECTURE` : la direction n'a
  que ceux-là.
- `src/droits/prix.ts` : `sansPrixInterdits(valeur, regles, droits)`, avec `regles = {champ: [droits exigés]}` ; retire le champ à toute
  profondeur, tableaux compris, si **un** droit manque. Un champ calculé (marge) exige les droits de tous les prix dont il vient.
  `champPermis(champ, regles, droits)` : pour les tris, filtres et exports.
- `src/droits/perimetre.ts` : `societesLisibles(utilisateur)` rend les codes : la société active, les deux avec `vue-consolidee`,
  aucun sans société active. L'écriture porte toujours sur la société active seule.
- `src/connexion/acces.guard.ts` : `@Droit('…')` ; `@Connecte(true)` pour une route ouverte à toute personne connectée (`/moi`,
  `/deconnexion`). Une route sans `@Public()`, `@Administrateur`, `@Droit` ni `@Connecte` : 403 (R9).
- `UtilisateurConnecte` gagne `droits: Droit[]`.
- Écran : cases nommées par le rôle (« Achats », « Qualité »…) dans un groupe « Rôles Eden Bloom » ou « Rôles Veggie X » ; case
  « Direction ». Rôles absents de l'envoi s'il n'y en a aucun à la création.
- Écran : Finance ou Direction coche et bloque « Compte sensible ». Décocher une société retire « Direction ». « Direction » cochée bloque « Qualité », et l'inverse, en le disant. Filtre : une option par
  nom de rôle, commune aux deux sociétés ; la colonne précise la société.
