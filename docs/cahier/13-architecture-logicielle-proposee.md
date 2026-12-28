# 13. Architecture logicielle proposée

ARC-01 — Application web responsive, multi-sociétés, avec un seul référentiel logique. Proposition : frontend React/Next.js, backend Django/Python, PostgreSQL, stockage objet compatible S3, file de tâches et workers, API REST JSON. Variante Odoo à étudier si les écarts métier et coûts de personnalisation sont acceptables. La technologie est une décision non validée.

| **Couche** | **Spécification** |
|----|----|
| Interface | Menus par rôle, recherche globale autorisée, listes filtrables, formulaires, mobile chauffeur/station, QR et upload pièces. FR/ES dès P1 proposé. |
| Domaine | Modules commandes, achats, qualité, stocks, expéditions, transport, documents, facturation, paiements et reporting. |
| Base relationnelle | Transactions ACID, clés étrangères, contraintes, migrations versionnées, Decimal pour poids et montants. |
| Fichiers | Objets privés, checksum, métadonnées SQL, accès temporaire, analyse antivirus, versions. |
| Traitement asynchrone | Outbox, notifications, import fichiers, OCR P2, retries avec backoff, file d’erreurs et replay autorisé. |
| Environnements | Développement, recette, production isolés ; CI/CD, secrets hors code, migrations testées, rollback. |

## ARC-02 — Intégrité

Toutes les entités transactionnelles ont un UUID, company_id (ou partage explicite), created_at, updated_at, created_by, statut et version de verrouillage. Dates stockées UTC, affichage local Maroc/Espagne. Séquences par société/type/exercice, unicité et règles de validation serveur. Journal immuable des transitions et exports sensibles.

## ARC-03 — Interface

Chaque dossier a un onglet résumé, lignes produit, chronologie, pièces, anomalies, coûts/marge (habilités) et règlements. Recherche par BC, lot, palette, DUM, CMR, camion, facture, client. Les écrans métiers affichent les champs obligatoires, contrôles, responsable et prochaine action.

