# Lot 6 · Transport et livraison

Epic [EBXV-6](https://ayaddeveloppement.atlassian.net/browse/EBXV-6). Copie du 28/12/2026 : **le statut se lit dans Jira, pas ici.**

**But :** suivre le trajet et les retards, livrer, récupérer le bon signé, gérer les litiges.

**Cahier des charges :** chapitres 6B, 8 et 9.

**Tickets :** L6-01 à L6-06.

## L6-01 · Missions, arrêts, jalons et incidents ; accès limité du chauffeur

[EBXV-48](https://ayaddeveloppement.atlassian.net/browse/EBXV-48)

**But :** organiser et suivre chaque trajet.

**Doit marcher :** transporteur, chauffeur, véhicule, coût et arrêts ; heures prévues et réelles à chaque jalon ; incidents avec responsable et échéance ; le chauffeur ne voit que ses missions.

**Cahier :** TR-01, TR-02, test T08

**À finir avant :** L5-02

**Hors V1 :** GPS et capteurs

## L6-02 · Bon de livraison par client et par arrêt, quantités acceptées et refusées

[EBXV-49](https://ayaddeveloppement.atlassian.net/browse/EBXV-49)

**But :** livrer chaque client avec son propre bon.

**Doit marcher :** 2 clients, 2 lots et 2 arrêts donnent un bon par arrêt ; quantités commandées, chargées, livrées, acceptées et refusées séparées ; acceptées + refusées = livrées, sauf anomalie justifiée.

**Cahier :** LIV-01, LIV-03, test T04

**À finir avant :** L6-01

## L6-03 · Bon signé et cacheté : dépôt, contrôle, validation

[EBXV-50](https://ayaddeveloppement.atlassian.net/browse/EBXV-50)

**But :** récupérer la preuve de livraison.

**Doit marcher :** scan ou photo du bon signé et cacheté, ou signature électronique ; contrôle de lisibilité, référence, date et réserves ; le statut de la preuve est indépendant de la livraison.

**Cahier :** LIV-02, LIV-04

**À finir avant :** L6-02, L1-05

**À trancher :** valeur de la signature électronique pour les clients et le factor

## L6-04 · Heure d'arrivée estimée, alertes de retard, note des transporteurs

[EBXV-51](https://ayaddeveloppement.atlassian.net/browse/EBXV-51)

**But :** prévenir avant que le client n'attende.

**Doit marcher :** heure estimée par arrêt, saisie à la main et comparée au créneau promis ; alerte selon un seuil configurable ; ponctualité, retard, coût et litiges par transporteur.

**Cahier :** TR-04, test T04

**À finir avant :** L6-01

## L6-05 · Agréage à destination et comparaison départ / arrivée

[EBXV-52](https://ayaddeveloppement.atlassian.net/browse/EBXV-52)

**But :** comparer l'état de la marchandise au départ et à l'arrivée.

**Doit marcher :** rapport du destinataire relié au bon, au lot et à l'arrêt ; les deux rapports côte à côte, critère par critère ; contre-expertise possible ; rapports d'origine conservés.

**Cahier :** AGR-03, AGR-04

**À finir avant :** L6-02, L4-05

## L6-06 · Litiges et réclamations, avoir proposé

[EBXV-53](https://ayaddeveloppement.atlassian.net/browse/EBXV-53)

**But :** traiter un refus jusqu'au bout.

**Doit marcher :** 24 t livrées et 23,5 t acceptées ouvrent un litige sur 0,5 t ; responsable, délai et cause possible, jamais attribuée automatiquement ; avoir proposé mais pas créé tout seul ; retour, revente ou destruction.

**Cahier :** LIV-03, AGR-04, AGR-05, tests T05 et T10

**À finir avant :** L6-05
