# 7B. Module export — suivi douanier, clôture et finance

## EXP-05 — Jalons et preuves

| **Jalon** | **État et preuve attendue** |
|----|----|
| Préparation export | BC confirmé, lot libéré, agréage final, pièces de départ, planning et responsable. |
| Dossier transitaire | Transmis / reçu / correction demandée / complet ; horodatage et accusé. |
| Douane export | Déclaration préparée / déposée / en contrôle / rectifiée / autorisée, selon étapes effectives ; référence officielle et document. |
| Port et sortie Maroc | Arrivée, attente, embarquement si applicable, sortie confirmée et preuve officielle disponible ; suivi des blocages et ETA. |
| Import / remise VX | Transmission du dossier validé et références douanières à Veggie X ; suivi réception import et incidents. |
| Clôture export | DUM définitive et preuve de sortie selon procédure, facture export, justificatifs, frais et anomalies validés ; suivi financier séparé. |

## EXP-06 — Coûts et règlement intersociétés

Ventiler par dossier/camion : transitaire, contrôles, analyses, formalités, port, ferry, fret, frais d’attente et autres coûts. Enregistrer devis, facture prestataire, paiement, société payeuse, estimation/réel, devise et clé de répartition ; éviter le double comptage. Suivre la créance export Eden Bloom sur Veggie X, règlement en devises, justificatif bancaire, rapprochement et échéances de suivi export selon les règles applicables à valider avec finance.

## EXP-07 — Interface et spécifications techniques

Tableau export : dossiers à préparer, en attente contrôle, DUM à compléter, mainlevées, départs, sorties à confirmer, délais, pièces manquantes, coûts/kg et créances export. Entités : export_case, export_case_shipment, export_milestone, export_requirement, broker_submission, customs_evidence, cost_allocation et payment_allocation ; chaque jalon conserve source, date, validateur et preuve. API : POST /export-cases ; POST /export-cases/{id}/milestones ; POST /export-cases/{id}/close.

Test T11 : suivre un dossier DUM de dépôt à sortie confirmée ; rejeter une clôture avec pièce obligatoire manquante ; rapprochement des poids et de la valeur avec facture et packing list ; transmettre une seule facture miroir VX, imputer les coûts puis vérifier la preuve de règlement. À valider : formalités exactes, responsabilité du transitaire, pièces par produit, échéances et accès aux portails.

