# ERP Eden Bloom × Veggie X — tickets de la V1

_28/12/2026 — l'avancement se suit dans Jira, projet **EBXV** (`https://ayaddeveloppement.atlassian.net/browse/EBXV-1`), relié à la
fiche AYADD-1. Ce document garde la correspondance code ↔ clé et l'ordre des tickets._

Source unique : le cahier des charges v1.1 (`docs/cahier/INDEX.md`). Détail de chaque ticket : `docs/tickets/lot-N.md`. Tout ce qu'il ne classe pas en P2 est dans la V1.

## Comment on se repère

| Repère | Exemple | Où il apparaît |
|---|---|---|
| **Code** (donne le lot et l'ordre) | `L3-01` | début du titre Jira |
| **Clé Jira** | `EBXV-28` | spécification, branche, commits, PR |
| **Référence du cahier** | `ST-01`, `§5` | ticket, spécification, tests |

Pour le ticket `EBXV-28` :

- titre : `L3-01 · Réception physique, pesée manuelle, lot QR en quarantaine`
- spécification : `docs/specs/EBXV-28-reception.md`
- branche : `feat/EBXV-28-reception`
- commit et PR : `EBXV-28 : réception physique et pesée (ST-01)`

**Contenu d'une spécification** : but en une phrase, références du cahier, ce qui doit marcher, ce qui est exclu, tickets à
finir avant.

**Statuts** : À faire → En cours → Terminé. Terminé = tests verts, PR fusionnée, critères du cahier vérifiés.

**Lancer un ticket** : donner son code ou sa clé (« lance L3-01 »). On lit le ticket, puis les paragraphes cités du cahier, puis
la spécification ; le ticket passe En cours et reçoit en commentaire le lien de la PR.

## Lot 1 — Socle (EBXV-1)

| Code | Jira | Ticket | Cahier | Après |
|---|---|---|---|---|
| L1-01 | EBXV-10 | Projet, base de données, tests automatiques, environnements | ARC-01 | choix de la technologie |
| L1-02 | EBXV-11 | Sociétés, utilisateurs, connexion renforcée | ORG-03, SEC-01, §14 | L1-01 |
| L1-03 | EBXV-12 | Rôles et cloisonnement par société et site, prix confidentiels compris | §16, SEC-01, SYNC, T08 | L1-02 |
| L1-04 | EBXV-13 | Historique non effaçable, numérotation par société, verrouillage des pièces validées | ORG-03, ARC-02 | L1-03 |
| L1-05 | EBXV-14 | Dépôt de documents : versions, droits, liens expirants, antivirus | DOC-02, ARC-01 | L1-03 |
| L1-06 | EBXV-15 | Fiches produits et variantes, unités et conversions | REF-01, REF-05, §3 | L1-04 |
| L1-07 | EBXV-16 | Fiches clients, producteurs, parcelles et fournisseurs | §3 | L1-04 |
| L1-08 | EBXV-17 | Fiches stations, entrepôts et transporteurs | ORG-04, §3 | L1-04 |
| L1-09 | EBXV-18 | Structure des écrans : menus par rôle, français / espagnol, mobile, recherche | §1, ARC-01, ARC-03 | L1-03 |
| L1-10 | EBXV-19 | Tâches, notifications (application et email) et événements fiables | AUT-01, API-02, ARC-01 | L1-04 |

## Lot 2 — Commandes et achats (EBXV-2)

| Code | Jira | Ticket | Cahier | Après |
|---|---|---|---|---|
| L2-01 | EBXV-20 | Prospects, contacts, relances, offres et prix par client | COM-01 | L1-07 |
| L2-02 | EBXV-21 | Commande client multi-lignes, pièce d'origine, doublons | COM-02, COM-03, §4 | L1-06, L1-07 |
| L2-03 | EBXV-22 | Contrôles de la commande : stock, capacité, marge, encours ; statuts | COM-04 | L2-02 |
| L2-04 | EBXV-23 | Dossier opération et commande interne Veggie X → Eden Bloom, sans doublon | SYNC-01 à 04, COM-05, T01 | L2-02 |
| L2-05 | EBXV-24 | Confirmation par Eden Bloom : quantités, date, prix interne | §2 étape 3 | L2-04 |
| L2-06 | EBXV-25 | Prévision des besoins et contrats producteurs | ACH-01 | L1-07 |
| L2-07 | EBXV-26 | Commande producteur, avances, achats directs et propres parcelles | ACH-02, ACH-03 | L2-05 |
| L2-08 | EBXV-27 | Facture et dette producteur, rapprochement avec la réception | ACH-02, ACH-04 | L2-07, L3-01 |

## Lot 3 — Station et stock (EBXV-3)

| Code | Jira | Ticket | Cahier | Après |
|---|---|---|---|---|
| L3-01 | EBXV-28 | Réception physique, pesée manuelle, lot QR en quarantaine | ST-01 | L2-07 |
| L3-02 | EBXV-29 | Décision de réception : accepté, refusé, en attente | ST-02 | L3-01 |
| L3-03 | EBXV-30 | Tri et conditionnement, bilan des poids et coûts | ST-03, T02 | L3-02 |
| L3-04 | EBXV-31 | Palettes, étiquettes QR et mouvements de stock | ST-04 | L3-03 |
| L3-05 | EBXV-32 | Réservation du stock sans double allocation | ST-04, REF-03 | L3-04 |
| L3-06 | EBXV-33 | Traçabilité lot ↔ client et rappel de lot | REF-02, REF-04, QUA-03, T09 | L3-04, L6-02 |
| L3-07 | EBXV-34 | Suivi de station : rendement, écarts, âge du stock | ST-05 | L3-04 |

## Lot 4 — Qualité (EBXV-4)

| Code | Jira | Ticket | Cahier | Après |
|---|---|---|---|---|
| L4-01 | EBXV-35 | Modèles de contrôle par produit, client et destination ; fiche qualité | QUA-01 | L3-01 |
| L4-02 | EBXV-36 | Analyses de laboratoire et certificats, périmètre et validité | QUA-02 | L3-01 |
| L4-03 | EBXV-37 | Libération et blocage des lots | QUA-03, T03 | L4-01, L4-02 |
| L4-04 | EBXV-38 | Agréage à l'arrivée en station, rapport PDF signé | AGR-01, AGR-05 | L4-01 |
| L4-05 | EBXV-39 | Agréage avant chargement, blocage des palettes | AGR-02 | L4-03, L3-04 |

## Lot 5 — Export et import (EBXV-5)

| Code | Jira | Ticket | Cahier | Après |
|---|---|---|---|---|
| L5-01 | EBXV-40 | Dossier export et formalités paramétrables | EXP-04 | L2-05 |
| L5-02 | EBXV-41 | Préparation et chargement du camion, plusieurs clients et lots | EXP-01, REF-03 | L3-05, L4-05 |
| L5-03 | EBXV-42 | Autorisation de départ : lot libéré, poids cohérents, pièces présentes | EXP-02, EXP-03, T03 | L5-01, L5-02 |
| L5-04 | EBXV-43 | Packing list et bon de livraison export | EXP-01, §7 | L5-02 |
| L5-05 | EBXV-44 | Transitaire, DUM et jalons douaniers jusqu'à la sortie | EXP-05, EXP-07, T11 | L5-01 |
| L5-06 | EBXV-45 | Dossier d'import Veggie X | §7, §2 étape 6 | L5-05 |
| L5-07 | EBXV-46 | Coûts du dossier export et répartition | EXP-06 | L5-01 |
| L5-08 | EBXV-47 | Clôture du dossier et tableau de suivi export | EXP-05, EXP-07, T11 | L5-05, L7-02 |

## Lot 6 — Transport et livraison (EBXV-6)

| Code | Jira | Ticket | Cahier | Après |
|---|---|---|---|---|
| L6-01 | EBXV-48 | Missions, arrêts, jalons et incidents ; accès limité du chauffeur | TR-01, TR-02, T08 | L5-02 |
| L6-02 | EBXV-49 | Bon de livraison par client et par arrêt, quantités acceptées et refusées | LIV-01, LIV-03, T04 | L6-01 |
| L6-03 | EBXV-50 | Bon signé et cacheté : dépôt, contrôle, validation | LIV-02, LIV-04 | L6-02, L1-05 |
| L6-04 | EBXV-51 | Heure d'arrivée estimée, alertes de retard, note des transporteurs | TR-04, T04 | L6-01 |
| L6-05 | EBXV-52 | Agréage à destination et comparaison départ / arrivée | AGR-03, AGR-04 | L6-02, L4-05 |
| L6-06 | EBXV-53 | Litiges et réclamations, avoir proposé | LIV-03, AGR-04, AGR-05, T05, T10 | L6-05 |

## Lot 7 — Factures et remise (EBXV-7)

| Code | Jira | Ticket | Cahier | Après |
|---|---|---|---|---|
| L7-01 | EBXV-54 | Modèles de factures, pro forma et avoirs ; taxes, devises, PDF figé | FAC-01 | L1-04 |
| L7-02 | EBXV-55 | Facture export et facture d'achat miroir unique | ORG-01, FAC-02, EXP-01, T07 | L7-01, L5-04 |
| L7-03 | EBXV-56 | Facture client, rapprochement et avoirs | ORG-02, FAC-02 | L7-01, L6-02 |
| L7-04 | EBXV-57 | Remise de la facture et suivi des originaux | DOC-01, T06 | L7-03, L6-03 |
| L7-05 | EBXV-58 | Dossier financier : pièces manquantes et relances | DOC-01, DOC-02, LIV-04, T06 | L7-04 |

## Lot 8 — Finance (EBXV-8)

| Code | Jira | Ticket | Cahier | Après |
|---|---|---|---|---|
| L8-01 | EBXV-59 | Règlements partiels et multiples, rapprochement bancaire | FIN-01 | L7-03 |
| L8-02 | EBXV-60 | Balance âgée et encours client | FIN-01 | L8-01 |
| L8-03 | EBXV-61 | Factoring : contrat, dossier, avance, frais et solde | FIN-02, T07 | L8-01, L7-05 |
| L8-04 | EBXV-62 | Compte entre les deux sociétés et change | FIN-03, EXP-06 | L8-01, L7-02 |
| L8-05 | EBXV-63 | Prévision de trésorerie et export comptable | FIN-03 | L8-04 |

## Lot 9 — Pilotage et mise en service (EBXV-9)

| Code | Jira | Ticket | Cahier | Après |
|---|---|---|---|---|
| L9-01 | EBXV-64 | Calcul des marges et répartition des coûts | PIL-01, T07 | L5-07, L7-03, L8-03 |
| L9-02 | EBXV-65 | Tableaux de bord direction et commercial | PIL-02 | L9-01 |
| L9-03 | EBXV-66 | Tableaux de bord station, qualité, logistique et finance ; exports | PIL-02 | L9-01 |
| L9-04 | EBXV-67 | Alertes : responsables, délais et escalade | AUT-01 | L1-10, L8-03 |
| L9-05 | EBXV-68 | Recette T01 à T11, sécurité, performance, restauration | §17 | L9-01 à L9-04 |
| L9-06 | EBXV-69 | Reprise des données, guides, formation et pilote | §17, §18 | L9-05 |

## P2 — hors V1

GPS et capteurs (TR-03), balance connectée (ST-01), lecture automatique (OCR), portail client, WhatsApp, connexions douane,
rapprochement bancaire automatique, dépôt hors connexion par le chauffeur.

## À trancher, avec le ticket bloqué

| Question | Bloque |
|---|---|
| Technologie et hébergement (le cahier ne tranche pas) | L1-01 |
| Marge : l'exemple compte l'achat sur 24 t, le test T02 reçoit 26 t. Quel poids payer selon le contrat ? | L2-07, L9-01 |
| Stations, seuils, analyses et tolérances | L4-01 à L4-05 |
| Incoterms, qui paie le fret, importateur officiel, formalités exactes | L5-01, L5-07 |
| Taxes, mentions, change, prix entre sociétés | L7-01, L7-02 |
| Contrat et pièces exigées par le factor | L8-03 |
