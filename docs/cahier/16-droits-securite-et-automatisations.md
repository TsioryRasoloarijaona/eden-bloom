# 16. Droits, sécurité et automatisations

| **Rôle** | **Droits principaux (hors administration technique)** |
|----|----|
| Direction | Lecture consolidée et approbations définies ; pas de contournement qualité. |
| Commercial VX | Clients/BC/prix vente, disponibilité et livraison ; pas de coût producteur sauf autorisation. |
| Achats EB | Producteurs, BC fournisseur, coûts EB ; pas de prix client final. |
| Station / qualité | Réception, lots, pesées, contrôles ; libération réservée au rôle qualité. |
| Export / logistique | Dossiers, documents, chargement, missions ; autorisation départ selon rôle. |
| Finance EB/VX | Factures, règlements, rapprochements de sa société ; finance VX : factoring. |
| Chauffeur / client | Accès nominatif ou lien expirant à la mission/commande et pièces autorisées. |
| Admin technique | Paramétrage, utilisateurs, support audité ; pas de validation métier par défaut. |

SEC-01 — Authentification renforcée (MFA pour comptes sensibles), contrôle d’accès serveur RBAC + société/site, séparation validation/émission/paiement selon rôle, chiffrement transit/repos, secrets gérés, logs et sauvegardes. Tester accès intersociétés, IDOR, upload malveillant et restauration. Politique conservation et protection des données à valider.

## AUT-01 — Alertes et tâches

Chaque déclencheur affecte un responsable, délai, priorité et lien dossier : nouveau BC, prix/marge hors seuil, stock insuffisant, analyse absente/expirée, départ bloqué, agréage manquant ou refusé, formalité export en retard, ETA dépassée, BL/cachet manquant, facture non remise, créance échue, factor rejeté, écart intersociétés. Email/in-app P1 ; WhatsApp Business et résumés automatiques selon accès P2. Relances escaladées, dédupliquées et traçables. OCR P2 : revue humaine obligatoire avant intégration.

