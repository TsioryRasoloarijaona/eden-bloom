# Lot 3 · Station et stock

Epic [EBXV-3](https://ayaddeveloppement.atlassian.net/browse/EBXV-3). Copie du 28/12/2026 : **le statut se lit dans Jira, pas ici.**

**But :** peser, créer un lot avec QR code, trier, faire les palettes, réserver le stock.

**Cahier des charges :** chapitres 3 et 5.

**Tickets :** L3-01 à L3-07.

## L3-01 · Réception physique, pesée manuelle, lot QR en quarantaine

[EBXV-28](https://ayaddeveloppement.atlassian.net/browse/EBXV-28)

**But :** enregistrer chaque arrivée à la station.

**Doit marcher :** poids brut, tare et net calculé ; ticket de pesée, bon du producteur et photos ; un lot avec QR code est créé, en quarantaine.

**Cahier :** ST-01

**À finir avant :** L2-07

**Hors V1 :** balance connectée

## L3-02 · Décision de réception : accepté, refusé, en attente

[EBXV-29](https://ayaddeveloppement.atlassian.net/browse/EBXV-29)

**But :** décider du sort de la marchandise reçue.

**Doit marcher :** quantité reçue distincte de la quantité acceptée ; refus total ou partiel, ou mise en attente ; motifs, photos et responsable ; retour ou règlement fournisseur déclenché.

**Cahier :** ST-02

**À finir avant :** L3-01

## L3-03 · Tri et conditionnement, bilan des poids et coûts

[EBXV-30](https://ayaddeveloppement.atlassian.net/browse/EBXV-30)

**But :** suivre ce que devient la marchandise au tri.

**Doit marcher :** 26 t reçues donnent 24 t export, 1,5 t de second choix et 0,5 t de pertes, soit un rendement de 92,31 % ; poids entrant = sorties + pertes ; coûts de main-d'œuvre et d'emballage ; lots de sortie reliés aux lots d'entrée.

**Cahier :** ST-03, test T02

**À finir avant :** L3-02

## L3-04 · Palettes, étiquettes QR et mouvements de stock

[EBXV-31](https://ayaddeveloppement.atlassian.net/browse/EBXV-31)

**But :** savoir où est chaque palette.

**Doit marcher :** étiquette QR ; cartons, poids net, calibre, lot et chambre froide ; mouvements horodatés ; stock total, bloqué, disponible et réservé séparés.

**Cahier :** ST-04

**À finir avant :** L3-03

## L3-05 · Réservation du stock sans double allocation

[EBXV-32](https://ayaddeveloppement.atlassian.net/browse/EBXV-32)

**But :** réserver des palettes pour une ligne de commande.

**Doit marcher :** deux réservations simultanées ne prennent jamais la même palette ; le stock ne devient jamais négatif ; une commande peut être servie en plusieurs fois.

**Cahier :** ST-04, REF-03

**À finir avant :** L3-04

## L3-06 · Traçabilité lot ↔ client et rappel de lot

[EBXV-33](https://ayaddeveloppement.atlassian.net/browse/EBXV-33)

**But :** remonter du client au producteur, et l'inverse.

**Doit marcher :** lots fractionnés ou regroupés avec leurs quantités ; recherche dans les deux sens ; en cas de rappel, stock bloqué, liste des clients touchés exportée et responsables prévenus.

**Cahier :** REF-02, REF-04, QUA-03, test T09

**À finir avant :** L3-04, L6-02

## L3-07 · Suivi de station : rendement, écarts, âge du stock

[EBXV-34](https://ayaddeveloppement.atlassian.net/browse/EBXV-34)

**But :** mesurer la performance de la station.

**Doit marcher :** rendement export, écart de tri, coût conditionné, âge des lots et température ; alerte selon le seuil du produit.

**Cahier :** ST-05

**À finir avant :** L3-04
