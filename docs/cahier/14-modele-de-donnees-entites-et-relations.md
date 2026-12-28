# 14. Modèle de données — entités et relations

Les noms ci-dessous constituent un schéma logique de départ. PK en UUID ; FK explicites ; les colonnes de montant comportent devise et taux lorsque nécessaire.

| **Entités principales** | **Champs et liens essentiels** |
|----|----|
| company, user, membership, role | Société, identité, rôle, périmètre site/client ; appartenance N:N. |
| product, variant, partner, site, parcel | Référentiels communs ; codes et variantes, producteurs/parcelles, clients, stations, profils de conformité. |
| operation, order, order_line | Dossier OP ; company, type (achat/vente), partner, ref, status ; lignes produit, quantité, prix. order_link relie lignes intersociétés. |
| receipt, receipt_line, lot, lot_genealogy | BR, commande, poids ; lot provenance, parents/enfants et poids d’allocation. |
| quality_check, sample, analysis, certificate | Contrôle, échantillon, résultat, validité, statut ; liens N:N aux lots/parcelles. |
| packing_order, packing_input, packing_output | Entrées, sorties, pertes, coût ; lot, produit, emplacement. |
| pallet, inventory_movement, reservation | Lot, poids, colis, QR, mouvement signé, source/destination ; ligne BC réservée. |
| shipment, trip, stop, allocation | Expédition, mission, arrêts ; allocation order_line + lot/palette + stop + quantité. |
| transport_event, temperature_event, incident | Trip, position/source, horodatage, ETA, mesures et action corrective. |
| delivery, delivery_line, proof | Arrêt/client, quantités; preuve signature/cachet, réserves, document et validation. |

