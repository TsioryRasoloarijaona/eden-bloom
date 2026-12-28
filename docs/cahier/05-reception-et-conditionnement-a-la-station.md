# 5. Réception et conditionnement à la station

## ST-01 — Réception physique

Créer un BR (bon de réception) à chaque arrivée : station, fournisseur, parcelle, commande, chauffeur, heure arrivée, date récolte, produit/calibre, poids brut, tare, net calculé, ticket de pesée, BL producteur, photos, opérateur. Support pesée manuelle P1 ; interface balance P2 si disponible. Générer un lot QR et stock en quarantaine.

## ST-02 — Décision de réception

Quantité reçue distincte de quantité acceptée. Le contrôle qualité accepte, refuse partiellement ou totalement, ou met en attente. Enregistrer motifs, photos, quantités, décision et responsable ; déclencher retour ou règlement fournisseur selon accord.

## ST-03 — Tri et conditionnement

Ordre de conditionnement par produit, lot, station et commande. Enregistrer entrées, premier choix export, second choix, déchets/pertes, consommables, main-d’œuvre, prestation station et emballages. Affecter lots de sortie aux lots d’entrée ; contrôle : poids entrant = sorties + pertes constatées, avec tolérance justifiée.

## ST-04 — Stock et palettes

Créer étiquettes et palettes QR ; numéro, cartons, poids net, calibre, catégorie, lot, chambre froide, date d’emballage, date limite si pertinente. Mouvements horodatés (entrée, réservation, transfert, sortie, retour, rebut). Stock total, bloqué, disponible et réservé séparés. Réservation atomique empêchant double allocation et stock négatif.

## ST-05 — Suivi station

| **Indicateur** | **Calcul / suivi** |
|----|----|
| Rendement export | kg premier choix / kg réceptionnés × 100. |
| Écart de tri | kg deuxième choix + kg déchets ; motifs et destination. |
| Coût conditionné | Matière + prestation + consommables + main-d’œuvre affectée, déduction de valorisation secondaire selon règle validée. |
| Stock et délai | Âge des lots ; température enregistrée ; alerte selon seuil produit. |

