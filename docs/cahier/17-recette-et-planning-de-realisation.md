# 17. Recette et planning de réalisation

La recette est réalisée sur données fictives puis sur un pilote contrôlé, avec procès-verbal par responsable. Les scénarios suivants sont des critères minimaux de mise en production P1.

| **Test** | **Critère d’acceptation mesurable** |
|----|----|
| T01 — BC / SYNC | Créer BC VX à 2 lignes ; commande EB créée une seule fois même après retry. Prix internes et finaux distincts. |
| T02 — Station / lots | Réception 26 t puis 24 t export, 1,5 t second choix, 0,5 t pertes ; stock et rendement 92,31 % cohérents. |
| T03 — Qualité | Analyse obligatoire absente/non conforme : départ refusé. Libération nominative après conformité ; audit présent. |
| T04 — Logistique | 2 clients, 2 lots, 2 arrêts ; BL par arrêt, ETA et alerte retard ; aucun sur-allocation de palette. |
| T05 — Livraison | 24 t livrées, 23,5 t acceptées ; 0,5 t refusées, réserves et avoir potentiel ; preuve validée distincte. |
| T06 — Documents | Facture créée et non remise ; BL reçu mais non validé : dossier incomplet. Validation preuves débloque dossier selon profil. |
| T07 — Finance | Facture miroir unique, encaissement partiel et avance factor non doublée ; CA consolidé 24 000 €, marge 8 500 € (exemple §12). |
| T08 — Sécurité | Commercial VX ne lit pas coût fournisseur EB ; chauffeur ne voit pas autres missions ; correction pièce émise via avoir. |
| T09 — Résilience | Retry import/événement sans doublon ; restauration d’une sauvegarde de test ; recherche lot → clients complète. |

Propositions de performance : listes et dossiers usuels p95 ≤ 2 s hors fichiers/intégrations ; RPO 24 h et RTO 8 h maximum à confirmer selon exploitation. Test de charge sur volumes estimés, audit de sécurité et recette utilisateurs avant lancement.

