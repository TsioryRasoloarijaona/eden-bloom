# 6B. Agréage à destination, litiges et règlement

## AGR-03 — Réception chez Veggie X ou le client final

Récupérer le rapport d’agréage du destinataire (scan/PDF ou fiche numérique), lié au BL, au lot, aux palettes et à l’arrêt du camion. Saisir heure d’arrivée et de contrôle, température, quantité reçue, échantillon, défauts, taux observés, photos, poids acceptés/refusés et réserves. Autoriser un rapport de contre-expertise indépendante.

## AGR-04 — Comparaison départ / arrivée

Comparer les deux rapports côte à côte par produit, lot, critère et unité : résultats observés, tolérances, photos, températures et poids. En cas d’écart ouvrir un litige avec responsable et délai ; identifier une cause éventuelle (station, transport, produit ou autre) sans l’attribuer automatiquement. Relier les justificatifs, le CMR, le BL signé/cacheté, le rapport laboratoire et les données de transport disponibles.

| **Exemple fictif** | **Quantités et situation** |
|----|----|
| Réception station | 26 000 kg réceptionnés ; après tri 24 000 kg exportables, 1 500 kg deuxième choix, 500 kg de pertes. |
| Agréage départ | 24 000 kg validés et chargés. Rapport lié à l’expédition et aux lots. |
| Agréage destination | 24 000 kg livrés ; 23 500 kg acceptés et 500 kg refusés avec réserves. |
| Clôture du litige | À 1 €/kg, 500 € d’avoir potentiel si déjà facturé ; validation commerciale/finance selon contrat, pas d’avoir automatique. |

## AGR-05 — Spécifications techniques et recette

Entités : grading_report (stade, opération, site, agréeur, modèle/version, statut, validation), grading_line (lot, allocation, produit, quantités), grading_measurement (critère, valeur, unité, seuil, résultat), grading_photo et grading_dispute. Liens vers BR, BL, échantillon, analyse et réclamation. API : POST /grading-reports ; POST /grading-reports/{id}/validate ; GET /lots/{id}/grading-history.

Test T10 : créer les trois agréages ; un lot refusé empêche le chargement ; un rapport destination avec 500 kg refusés crée un litige, conserve les rapports originaux et propose l’ajustement financier sans modifier la facture émise. KPI : taux de refus par producteur, taux de conformité départ/arrivée, litiges et coût des réclamations.

