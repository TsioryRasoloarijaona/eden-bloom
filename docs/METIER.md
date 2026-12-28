# Le métier en une page

Résumé pour s'orienter. En cas de doute, le cahier (`cahier/INDEX.md`) fait foi.

## Qui fait quoi
- **Eden Bloom (Maroc)** achète aux producteurs, trie, emballe, exporte. Elle ne vend **qu'à Veggie X** (ORG-01).
- **Veggie X (Espagne)** importe et vend aux clients européens. Elle seule facture les clients finaux (ORG-02).
- Deux sociétés, deux comptabilités, deux numérotations ; un **dossier opération (OP)** commun les relie (ORG-03, SYNC).

## Le parcours (§2)
1. Commande client → 2. commande interne à Eden Bloom → 3. confirmation → 4. station et qualité → 5. expédition →
6. transport et import → 7. livraison → 8. remise de la facture → 9. règlements et marge.

## Exemple fil rouge (T02, T05, T07, §12)
- 26 t reçues → 24 t export + 1,5 t second choix + 0,5 t pertes ; rendement 92,31 %.
- 24 t livrées → 23,5 t acceptées, 0,5 t refusée : litige, avoir **proposé**, jamais automatique.
- Ventes : Eden Bloom 15 600 €, Veggie X 24 000 €. CA consolidé = **24 000 €**, pas 39 600 €.
- Marges : Eden Bloom 3 600 € + Veggie X 4 900 € = **8 500 €** (35,42 %).

## Règles à ne jamais casser
1. Un lot non libéré ne part pas ; une validation commerciale ne lève pas un blocage sanitaire (AGR-02, QUA-03).
2. Une pièce validée ne se modifie pas : avoir ou rectificatif (SYNC, FAC-01).
3. Trois prix distincts : producteur, entre sociétés, client. Le commercial Veggie X ne voit pas le coût producteur ;
   l'acheteur Eden Bloom ne voit pas le prix client (§16, T08).
4. Une palette n'est jamais réservée deux fois ; le stock n'est jamais négatif (ST-04).
5. Commandée, chargée, livrée, acceptée et refusée sont cinq quantités ; acceptée + refusée = livrée (LIV-03).
6. Livraison et preuve ont chacune leur statut ; livré ne veut pas dire dossier complet (LIV-03, LIV-04).
7. L'avance du factor n'est pas un paiement du client : ne jamais compter l'argent deux fois (FIN-02).
8. Un message ou événement rejoué ne crée pas de doublon (SYNC, API-02, T01).
9. Plusieurs produits par commande, plusieurs clients et lots par camion, lots fractionnés ou regroupés (REF-02, REF-03).

## Vocabulaire
| Mot | Sens |
|---|---|
| BC / BR / BL | bon de commande / de réception / de livraison |
| Agréage | contrôle commercial de la marchandise : à l'arrivée, avant chargement, à destination |
| Libération | feu vert du responsable qualité sur un lot |
| DUM | déclaration officielle de douane marocaine ; déposée dans l'ERP, jamais produite par lui |
| MRN | référence de la déclaration d'import en Europe |
| CMR | lettre de transport routier international |
| Factoring | cession d'une facture à un organisme (le factor) qui avance l'argent |
| Facture miroir | la facture export d'Eden Bloom, reprise en facture d'achat chez Veggie X |

## Contradictions et trous du cahier (à trancher, ne pas deviner)
- Achat producteur : l'exemple de marge compte 24 t à 0,40 € (9 600 €), le test T02 reçoit 26 t (10 400 €). Le prix final
  après tri dépend du contrat (ACH-03) : quel poids est payé ? Bloque L2-07 et L9-01.
- Autres décisions ouvertes : dernière table de `TICKETS.md` et chapitre 18.
