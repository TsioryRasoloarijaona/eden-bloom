# 3. Référentiels et traçabilité produit

REF-01 — Le produit est saisi une fois et repris par ligne dans le BC, la réception, le lot, les fiches qualité, la packing list, les BL, factures et rapprochements douaniers jusqu’à la livraison. Les quantités réelles restent propres à chaque étape.

| **Référentiel** | **Données requises** |
|----|----|
| Produit / variante | Code commun, libellés FR/ES, famille, variété, calibre, catégorie, origine, unité, colis/kg, emballage, code douanier à confirmer, exigences température et qualité. |
| Producteur / parcelle | Identité, coordonnées, parcelles, campagne, cultures, certifications, historique traitements, contrats et validités. |
| Client / fournisseur | Identité légale, adresses, TVA/identifiants, devise, paiement, contact, encours, exigences produit, livraison et documents. |
| Station / entrepôt | Site, zone, chambre froide, capacité, sous-traitant, certifications. |
| Lot / palette | ID, lot parent, réception, récolte, origine, analyse liée, poids net, statut, QR/barcode, emplacement. |
| Transporteur | Contacts, flotte, chauffeur, remorque, tarifs, documents et performance. |

## Règles de traçabilité

- REF-02 — Généalogie N:N des lots : fractionnement et regroupement autorisés si compatibles ; conserver les quantités allouées et parents.

- REF-03 — Une commande peut être livrée en plusieurs camions ; un camion contient plusieurs produits, lots et clients. Allocation explicite par ligne.

- REF-04 — Recherche ascendante (client → producteur) et descendante (lot → tous BL clients) ; export de la liste des destinataires en cas de rappel.

- REF-05 — Quantités en unité commerciale et kg nets standardisés, colis/palettes distincts, conversions versionnées ; snapshots des libellés et prix sur documents validés.

