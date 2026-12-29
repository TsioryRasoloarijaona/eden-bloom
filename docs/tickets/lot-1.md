# Lot 1 · Socle

Epic [EBXV-1](https://ayaddeveloppement.atlassian.net/browse/EBXV-1). Copie du 28/12/2026 : **le statut se lit dans Jira, pas ici.**

**But :** se connecter selon son rôle ; gérer produits, clients, producteurs et stations.

**Cahier des charges :** chapitres 1, 3, 13, 14 et 16.

**Tickets :** L1-01 à L1-10.

## L1-01 · Projet, base de données, tests automatiques, environnements

[EBXV-10](https://ayaddeveloppement.atlassian.net/browse/EBXV-10)

**But :** poser la base technique du projet.

**Doit marcher :** environnements de développement, recette et production séparés ; tests lancés à chaque envoi de code ; migrations de base versionnées ; secrets hors du code.

**Cahier :** ARC-01

**À finir avant :** choix de la technologie et de l'hébergement (non tranché par le cahier)

## L1-02 · Sociétés, utilisateurs, connexion renforcée

[EBXV-11](https://ayaddeveloppement.atlassian.net/browse/EBXV-11)

**But :** gérer les deux sociétés et la connexion de leurs utilisateurs.

**Doit marcher :** un utilisateur peut appartenir à une ou deux sociétés ; double authentification pour les comptes sensibles.

**Cahier :** ORG-03, SEC-01, §14

**À finir avant :** L1-01

## L1-03 · Rôles et cloisonnement par société et site, prix confidentiels compris

[EBXV-12](https://ayaddeveloppement.atlassian.net/browse/EBXV-12)

**But :** chacun ne voit que ce que son rôle permet.

**Doit marcher :** droits contrôlés par le serveur ; le commercial Veggie X ne lit pas le coût producteur ; l'acheteur Eden Bloom ne lit pas le prix client ; la direction a une vue consolidée. Les refus sont testés.

**Cahier :** §16, SEC-01, SYNC (prix distincts), test T08

**À finir avant :** L1-02

## L1-04 · Historique non effaçable, numérotation par société, verrouillage des pièces validées

[EBXV-13](https://ayaddeveloppement.atlassian.net/browse/EBXV-13)

**But :** garder la preuve de qui a fait quoi, et protéger les pièces validées.

**Doit marcher :** numérotation par société, type et exercice, sans doublon ; une pièce validée ne se modifie pas, elle se corrige par un document rectificatif ou un avoir ; dates stockées en UTC.

**Cahier :** ORG-03, ARC-02, SYNC

**À finir avant :** L1-03

## L1-05 · Dépôt de documents : versions, droits, liens expirants, antivirus

[EBXV-14](https://ayaddeveloppement.atlassian.net/browse/EBXV-14)

**But :** déposer et retrouver les pièces d'un dossier.

**Doit marcher :** original et empreinte conservés ; versions ; recherche par société, opération, lot et type ; téléchargement selon les droits ; liens qui expirent ; analyse antivirus.

**Cahier :** DOC-02, ARC-01

**À finir avant :** L1-03

## L1-06 · Fiches produits et variantes, unités et conversions

[EBXV-15](https://ayaddeveloppement.atlassian.net/browse/EBXV-15)

**But :** saisir un produit une seule fois pour les deux sociétés.

**Doit marcher :** libellés français et espagnol, variété, calibre, catégorie, origine, emballage ; unité commerciale et kg nets ; conversions versionnées.

**Cahier :** REF-01, REF-05, §3

**À finir avant :** L1-04

## L1-07 · Fiches clients, producteurs, parcelles et fournisseurs

[EBXV-16](https://ayaddeveloppement.atlassian.net/browse/EBXV-16)

**But :** tenir les fiches des partenaires.

**Doit marcher :** client avec adresses, identifiants fiscaux, devise, paiement, encours et exigences ; producteur avec parcelles, campagnes, cultures, certifications, traitements et contrats.

**Cahier :** §3

**À finir avant :** L1-04

## L1-08 · Fiches stations, entrepôts et transporteurs

[EBXV-17](https://ayaddeveloppement.atlassian.net/browse/EBXV-17)

**But :** tenir les fiches des lieux et des transporteurs.

**Doit marcher :** plusieurs stations, propres ou sous-traitées, avec zones, chambres froides, capacités et certifications ; transporteur avec flotte, chauffeurs, tarifs et documents. Limite des rôles station et qualité à certains sites, sans accès aux données de site si aucun n'est choisi (SEC-01, reporté de L1-03).

**Cahier :** ORG-04, §3

**À finir avant :** L1-04

## L1-09 · Structure des écrans : menus par rôle, français / espagnol, mobile, recherche

[EBXV-18](https://ayaddeveloppement.atlassian.net/browse/EBXV-18)

**But :** donner le cadre commun à tous les écrans.

**Doit marcher :** menus selon le rôle ; français et espagnol ; ordinateur, tablette et téléphone ; recherche globale limitée aux droits ; modèle de fiche dossier avec ses onglets.

**Cahier :** §1, ARC-01, ARC-03

**À finir avant :** L1-03

## L1-10 · Tâches, notifications (application et email) et événements fiables

[EBXV-19](https://ayaddeveloppement.atlassian.net/browse/EBXV-19)

**But :** prévenir la bonne personne et synchroniser les deux sociétés sans perte.

**Doit marcher :** tâche avec responsable, délai et lien vers le dossier ; notification dans l'application et par email ; un événement rejoué ne crée pas de doublon.

**Cahier :** AUT-01, API-02, ARC-01

**À finir avant :** L1-04
