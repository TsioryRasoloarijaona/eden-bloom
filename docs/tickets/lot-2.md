# Lot 2 · Commandes et achats

Epic [EBXV-2](https://ayaddeveloppement.atlassian.net/browse/EBXV-2). Copie du 28/12/2026 : **le statut se lit dans Jira, pas ici.**

**But :** suivre les prospects, saisir une commande client, créer la commande interne, acheter aux producteurs.

**Cahier des charges :** chapitres 2 et 4.

**Tickets :** L2-01 à L2-08.

## L2-01 · Prospects, contacts, relances, offres et prix par client

[EBXV-20](https://ayaddeveloppement.atlassian.net/browse/EBXV-20)

**But :** suivre un prospect Veggie X jusqu'à sa commande.

**Doit marcher :** historique des appels et visites ; offre ; prix par produit, client et période ; relances ; offre transformée en commande.

**Cahier :** COM-01

**À finir avant :** L1-07

## L2-02 · Commande client multi-lignes, pièce d'origine, doublons

[EBXV-21](https://ayaddeveloppement.atlassian.net/browse/EBXV-21)

**But :** enregistrer le bon de commande d'un client.

**Doit marcher :** plusieurs produits par commande ; original conservé avec canal, date et version ; créneau, adresse, paiement et exigences ; doublon détecté sur client + référence + version.

**Cahier :** COM-02, COM-03, §4

**À finir avant :** L1-06, L1-07

## L2-03 · Contrôles de la commande : stock, capacité, marge, encours ; statuts

[EBXV-22](https://ayaddeveloppement.atlassian.net/browse/EBXV-22)

**But :** ne confirmer que les commandes tenables.

**Doit marcher :** aucune confirmation automatique si le stock manque ou si l'encours est dépassé ; seuils et approbateurs configurables ; exception tracée ; statuts de reçu à livré ou annulé.

**Cahier :** COM-04, §4

**À finir avant :** L2-02

## L2-04 · Dossier opération et commande interne Veggie X → Eden Bloom, sans doublon

[EBXV-23](https://ayaddeveloppement.atlassian.net/browse/EBXV-23)

**But :** relier les deux sociétés autour d'un même dossier.

**Doit marcher :** une commande Veggie X à 2 lignes crée une seule commande Eden Bloom en brouillon, même après une nouvelle tentative ; référence commune ; prix internes et finaux distincts.

**Cahier :** SYNC-01 à 04, COM-05, test T01

**À finir avant :** L2-02

## L2-05 · Confirmation par Eden Bloom : quantités, date, prix interne

[EBXV-24](https://ayaddeveloppement.atlassian.net/browse/EBXV-24)

**But :** Eden Bloom valide ce qu'elle peut livrer.

**Doit marcher :** quantités, date et prix interne validés par un responsable Eden Bloom ; la disponibilité vue par Veggie X se met à jour.

**Cahier :** §2 étape 3

**À finir avant :** L2-04

## L2-06 · Prévision des besoins et contrats producteurs

[EBXV-25](https://ayaddeveloppement.atlassian.net/browse/EBXV-25)

**But :** prévoir ce qu'il faudra acheter.

**Doit marcher :** besoins par produit, station, semaine et campagne ; récoltes prévisionnelles ; suivi des contrats producteurs.

**Cahier :** ACH-01

**À finir avant :** L1-07

## L2-07 · Commande producteur, avances, achats directs et propres parcelles

[EBXV-26](https://ayaddeveloppement.atlassian.net/browse/EBXV-26)

**But :** acheter la marchandise.

**Doit marcher :** commande avec date, prix au kg, avances et échéancier ; achats directs ; produits des propres parcelles avec leurs coûts ; prix convenu distinct du prix final après tri.

**Cahier :** ACH-02, ACH-03

**À finir avant :** L2-05

**À trancher :** poids payé au producteur selon le contrat. L'exemple de marge du cahier compte 24 t, le test T02 en reçoit 26.

## L2-08 · Facture et dette producteur, rapprochement avec la réception

[EBXV-27](https://ayaddeveloppement.atlassian.net/browse/EBXV-27)

**But :** savoir ce qu'Eden Bloom doit à chaque producteur.

**Doit marcher :** comparaison commande, réception et facture ; avances déduites ; solde à jour ; tout écart de quantité ou de prix justifié et validé avant clôture.

**Cahier :** ACH-02, ACH-04

**À finir avant :** L2-07, L3-01
