# 15. Modèle de données — finance, documents et API

| **Entités** | **Champs et liens essentiels** |
|----|----|
| invoice, invoice_line, credit_note | Société, type, tiers, numéros, devise, échéance, taxe ; référence de ligne vente/achat/BL et facture miroir. |
| document, document_link, delivery_receipt | Type, fichier, hash, version, validateur ; liens aux objets métier ; remise, canal, destinataire, preuve. |
| customs_declaration, customs_line | Direction export/import, référence officielle, statut, code, poids, facture/expédition. |
| cost, cost_allocation | Montant, nature, devise, estimé/réel, règle d’affectation aux lignes/expéditions. |
| payment, payment_allocation, factoring_case | Date, sens, bénéficiaire, preuve, montant ; imputation facture ; cession, avance, frais, retenue et solde. |
| task, notification, audit_event, outbox | Responsable, SLA, état, déduplication ; acteur, objet, ancienne/nouvelle valeur, horodatage. |

## API-01 — Contrats de service indicatifs

GET /api/v1/operations/{id} ; POST /orders ; POST /orders/{id}/confirm ; POST /receipts ; POST /lots/{id}/release ; POST /shipments/{id}/authorize ; POST /trips/{id}/events ; POST /deliveries/{id}/proofs ; POST /invoices/{id}/issue ; POST /factoring-cases ; POST /payments. API paginée et filtrée par périmètre ; OpenAPI documentée, erreurs structurées, versionnement et idempotency-key pour écritures.

## API-02 — Événements

OrderConfirmed, IntercompanyInvoiceIssued, LotReleased, ShipmentDeparted, ETAChanged, DeliveryRecorded, ProofValidated, InvoiceReceiptConfirmed, FactoringAccepted, PaymentAllocated. Chaque événement inclut event_id, company_id, entity_id, correlation_id, version, timestamp ; relecture contrôlée, sans duplication.

