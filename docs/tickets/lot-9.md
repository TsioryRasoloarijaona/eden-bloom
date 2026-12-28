# Lot 9 · Pilotage et mise en service

Epic [EBXV-9](https://ayaddeveloppement.atlassian.net/browse/EBXV-9). Copie du 28/12/2026 : **le statut se lit dans Jira, pas ici.**

**But :** voir les marges, les tableaux de bord et les alertes, puis tester et mettre en service.

**Cahier des charges :** chapitres 12, 16, 17 et 18.

**Tickets :** L9-01 à L9-06.

## L9-01 · Calcul des marges et répartition des coûts

[EBXV-64](https://ayaddeveloppement.atlassian.net/browse/EBXV-64)

**But :** connaître la marge réelle de chaque opération.

**Doit marcher :** marge par produit, lot, client, commande, camion, société et campagne ; exemple du cahier retrouvé : 24 000 € de ventes externes et 8 500 € de marge consolidée ; ventes internes jamais comptées deux fois ; estimé et réel séparés.

**Cahier :** PIL-01, test T07

**À finir avant :** L5-07, L7-03, L8-03

**À trancher :** poids d'achat retenu (24 t ou 26 t) selon le contrat producteur

## L9-02 · Tableaux de bord direction et commercial

[EBXV-65](https://ayaddeveloppement.atlassian.net/browse/EBXV-65)

**But :** donner la vue d'ensemble à la direction et aux commerciaux.

**Doit marcher :** chiffre d'affaires, marges, créances, dettes et anomalies ; commandes, prix, encours et taux de service ; filtres par société, période, produit et client ; accès au dossier source.

**Cahier :** PIL-02

**À finir avant :** L9-01

## L9-03 · Tableaux de bord station, qualité, logistique et finance ; exports

[EBXV-66](https://ayaddeveloppement.atlassian.net/browse/EBXV-66)

**But :** donner à chaque métier ses chiffres.

**Doit marcher :** kg reçus et exportés, rendement, lots bloqués ; camions en retard, bons en attente ; factures non remises et dossiers de factoring ; export CSV, Excel et PDF ; période, devise et fraîcheur affichées.

**Cahier :** PIL-02

**À finir avant :** L9-01

## L9-04 · Alertes : responsables, délais et escalade

[EBXV-67](https://ayaddeveloppement.atlassian.net/browse/EBXV-67)

**But :** ne laisser passer aucun retard ni oubli.

**Doit marcher :** alertes du cahier (analyse expirée, départ bloqué, bon manquant, facture non remise, créance échue, etc.) ; responsable, délai et priorité ; escalade sans doublon.

**Cahier :** AUT-01

**À finir avant :** L1-10, L8-03

**Hors V1 :** WhatsApp

## L9-05 · Recette T01 à T11, sécurité, performance, restauration

[EBXV-68](https://ayaddeveloppement.atlassian.net/browse/EBXV-68)

**But :** prouver que la V1 est prête.

**Doit marcher :** les 11 tests du cahier passent sur données fictives, avec un procès-verbal par responsable ; audit de sécurité ; test de charge ; sauvegarde restaurée.

**Cahier :** §17, §6B (T10), §7B (T11)

**À finir avant :** L9-01 à L9-04

## L9-06 · Reprise des données, guides, formation et pilote

[EBXV-69](https://ayaddeveloppement.atlassian.net/browse/EBXV-69)

**But :** mettre l'ERP entre les mains des équipes.

**Doit marcher :** données existantes reprises ; guides utilisateur et administrateur ; formation ; pilote contrôlé, puis mise en service.

**Cahier :** §17, §18

**À finir avant :** L9-05

**À trancher :** données à reprendre, dates et équipe pilote
