# 2. Flux de bout en bout et synchronisation

| **Étape et propriétaire** | **Résultat / synchronisation** |
|----|----|
| 1\. Veggie X : BC client | Commande client et besoins par ligne de produit. |
| 2\. Veggie X : BC fournisseur | BC à Eden Bloom ; crée une commande de vente EB liée, en brouillon. |
| 3\. Eden Bloom : confirmation | Quantités, date et prix internes validés ; actualise disponibilité VX. |
| 4\. Station / qualité | Réception, lots, analyses, rendement, palettes ; stock export libéré visible VX. |
| 5\. Eden Bloom : expédition | BL, packing list, facture export ; facture d’achat VX en brouillon et pièces accessibles. |
| 6\. Transport / import | CMR, DUM, jalons et ETA communs ; déclaration import et frais VX. |
| 7\. Veggie X : livraison | BL client par arrêt ; quantités acceptées, réserves et preuve signée/cachetée. |
| 8\. Veggie X : remise | Facture client remise, accusé de réception, dossier documentaire validé. |
| 9\. Finance | Factoring, règlement client, paiement EB, marge et rapprochement. |

## Règles de synchronisation (SYNC-01 à 04)

- Une référence OP commune relie les lignes des documents, lots et expéditions ; chaque société possède sa propre séquence légale.

- Création et mise à jour transactionnelles ou via événements fiables ; déduplication par identifiant source et type. Les brouillons sont validés par les responsables de la société destinataire.

- Le prix d’achat producteur, le prix intersociétés et le prix final sont trois champs distincts ; aucune propagation automatique de prix confidentiels.

- Annulation ou correction : événement compensatoire, avoir ou document rectificatif ; aucune modification silencieuse d’une pièce validée.

