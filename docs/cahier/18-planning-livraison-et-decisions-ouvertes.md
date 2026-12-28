# 18. Planning, livraison et décisions ouvertes

| **Lot indicatif** | **Livrables et durée proposée** |
|----|----|
| S1–2 — Cadrage | Ateliers métier, décisions, maquettes, modèle cible, backlog et plan de recette. |
| S3–6 — Socle | Multi-sociétés, référentiels, droits, BC/achats, réception, lots, stock. |
| S7–9 — Qualité/export | Analyses, conditionnement, palettes, documents, contrôles et import. |
| S10–12 — Transport/finance | Missions, ETA manuelles, BL, remise documentaire, factures, factoring et marge. |
| S13–15 — Pilote | Migration, tests E2E, sécurité, formation, correction et mise en production P1. |
| P2 — à chiffrer | GPS/capteurs, OCR, portails, WhatsApp, intégrations douane/comptabilité selon faisabilité. |

Estimation de travail : environ 15 semaines P1 (estimation initiale à réévaluer après ajout des modules détaillés d’agréage et export) pour deux développeurs expérimentés avec référents métier disponibles ; non contractuelle. Jalons de validation à chaque lot. Livrables : code source, migrations, documentation API, guides utilisateurs/administration, tests automatisés, modèles PDF, procédures de sauvegarde/déploiement, backlog P2.

## Décisions à valider avant développement ou mise en service

| **Sujet** | **Décision attendue / responsable** |
|----|----|
| Transport et import | Qui contracte et paie le fret ? Incoterms EB/VX et VX/client ; importateur officiel ; direct ou entrepôt ; transitaire. Direction/logistique. |
| Qualité et station | Stations propres/sous-traitées ; protocoles, seuils, analyses, certificats, tolérances et référents. Qualité. |
| Finance et documents | Prix intersociétés, facturation, taxes, change, mentions, factoring, cachet/original et délais. Finance/comptables. |
| Technique et données | Stack ou Odoo ; hébergement, volumes, langues, interfaces GPS/douane/compta, sécurité, rétention et SLA. Direction/IT. |
| Organisation | Responsables nominatifs, niveaux d’approbation, seuils, calendrier, budget, données à migrer et pilote. Direction. |
