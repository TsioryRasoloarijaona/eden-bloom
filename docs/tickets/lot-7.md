# Lot 7 · Factures et remise

Epic [EBXV-7](https://ayaddeveloppement.atlassian.net/browse/EBXV-7). Copie du 28/12/2026 : **le statut se lit dans Jira, pas ici.**

**But :** facturer dans chaque société, faire un avoir, prouver que la facture est bien arrivée.

**Cahier des charges :** chapitre 10.

**Tickets :** L7-01 à L7-05.

## L7-01 · Modèles de factures, pro forma et avoirs ; taxes, devises, PDF figé

[EBXV-54](https://ayaddeveloppement.atlassian.net/browse/EBXV-54)

**But :** préparer les pièces commerciales des deux sociétés.

**Doit marcher :** modèles et numérotation par société et par langue ; montant hors taxe, taxe, total, devise et taux ; PDF figé à la validation ; correction par avoir ou rectificatif.

**Cahier :** FAC-01

**À finir avant :** L1-04

**À trancher :** taxes, mentions et change, avec l'expert-comptable

## L7-02 · Facture export et facture d'achat miroir unique

[EBXV-55](https://ayaddeveloppement.atlassian.net/browse/EBXV-55)

**But :** facturer Veggie X une seule fois, sans ressaisie.

**Doit marcher :** Eden Bloom ne peut facturer que Veggie X ; la facture export crée une seule facture d'achat en brouillon chez Veggie X ; quantités, devises et références rapprochées.

**Cahier :** ORG-01, FAC-02, EXP-01, test T07

**À finir avant :** L7-01, L5-04

**À trancher :** prix entre les deux sociétés

## L7-03 · Facture client, rapprochement et avoirs

[EBXV-56](https://ayaddeveloppement.atlassian.net/browse/EBXV-56)

**But :** facturer le client final au juste montant.

**Doit marcher :** seule Veggie X facture les clients ; comparaison commande, bon, preuve et facture ; facturation à l'expédition ou à la livraison selon l'accord ; avoir si la quantité acceptée diffère ; tolérances configurables.

**Cahier :** ORG-02, FAC-02

**À finir avant :** L7-01, L6-02

## L7-04 · Remise de la facture et suivi des originaux

[EBXV-57](https://ayaddeveloppement.atlassian.net/browse/EBXV-57)

**But :** prouver que le client a bien reçu sa facture.

**Doit marcher :** facture à remettre, envoyée, reçue ou rejetée, avec canal, destinataire et preuve ; suivi du papier original s'il est exigé.

**Cahier :** DOC-01, test T06

**À finir avant :** L7-03, L6-03

## L7-05 · Dossier financier : pièces manquantes et relances

[EBXV-58](https://ayaddeveloppement.atlassian.net/browse/EBXV-58)

**But :** savoir si un dossier est prêt pour le factor.

**Doit marcher :** pièces manquantes calculées selon le client, le produit et la destination ; facture non remise ou bon non validé = dossier incomplet ; relances automatiques avec responsable.

**Cahier :** DOC-01, DOC-02, LIV-04, test T06

**À finir avant :** L7-04
