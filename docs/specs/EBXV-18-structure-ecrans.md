# EBXV-18 · L1-09 · Structure des écrans : menus, langues, téléphone, recherche

_Validée le 29/12/2026._

**But** : donner le cadre commun que tous les écrans suivants réutiliseront.

**Cahier** : §1, §16, ARC-01, ARC-03.

## Règles
| N° | Règle | Référence |
|---|---|---|
| R1 | Le menu dépend des rôles dans la société active ; il est calculé par le serveur. La direction voit tous les menus métier, quelle que soit la société active. | ARC-01, §16 |
| R2 | Le menu ne protège rien : chaque route garde son propre contrôle (L1-03). Une adresse tapée à la main, hors de son menu, affiche « Cette page ne fait pas partie de vos accès ». | SEC-01 |
| R3 | Sans rôle : Accueil seul, avec « Demandez vos accès à votre administrateur ». « Utilisateurs » reste réservé à l'administrateur. | §16 |
| R4 | Une page dont le module n'est pas développé dit « En préparation », sans faux chiffre ni bouton inutile. | proposé |
| R5 | Tous les textes existent en français et en espagnol, messages d'erreur, dates et titres d'onglet compris. Un texte manquant empêche la construction. | ARC-01 |
| R6 | La langue choisie est gardée avec le compte et suit la personne sur ses appareils. Avant tout choix : langue du navigateur, sinon français. | proposé |
| R7 | Ne sont pas traduits : noms de société, noms de personne, données saisies, codes. | proposé |
| R8 | La recherche globale ne rend que ce que la personne peut ouvrir, dans les sociétés qu'elle peut lire. Elle ne dit jamais qu'un résultat a été masqué. | ARC-01, SEC-01 |
| R9 | Fiche dossier à sept onglets : Résumé, Lignes produit, Chronologie, Pièces, Anomalies, Coûts et marge, Règlements. Un onglet interdit est absent. | ARC-03 |
| R10 | Tout s'utilise à 375, 768, 1024 et 1360 px, au doigt et au clavier, sans défilement horizontal de la page. | §1 |

## Qui voit quel menu
Tous les rôles ont Accueil et Dossiers. En gras : écrit au §1 ou au §16 ; le reste est proposé.

| Menu | Eden Bloom | Veggie X |
|---|---|---|
| Clients | – | **commercial**, finance |
| Commandes | achats | **commercial**, logistique, finance |
| Producteurs et achats | **achats**, finance | – |
| Station et stocks | **station**, **qualité**, logistique | – |
| Qualité | **qualité**, **station** | – |
| Export | **logistique** | – |
| Import | – | **logistique** |
| Transport et livraisons | **logistique** | **logistique**, **commercial** |
| Factures et règlements | **finance** | **finance** |
| Pilotage | **direction** seule | **direction** seule |

## Tables
- `utilisateur.langue` : `fr`, `es` ou vide (jamais choisie).

## Routes
- `GET /moi`, `PUT /moi/societe` : ajoutent `langue` et `menus`.
- `PUT /moi/langue` `{langue}` : toute personne connectée, pour elle seule. 400 si autre langue.
- `GET /recherche?texte=` : toute personne connectée. 2 à 100 caractères (400 sinon), 10 résultats au plus par sorte :
  `[{sorte, id, titre, detail}]`. Sans accent ni majuscule. Aujourd'hui une seule sorte : `utilisateur`, pour l'administrateur.

Commandes, lots, factures n'existent pas encore : chaque module ajoutera sa sorte, avec son droit et son périmètre.

## Écrans
- **Menu** : icône et nom ; ordre du tableau. À gauche dès 1024 px, replié avant.
- **Recherche** : en haut de chaque page connectée ; propose les pages du menu, puis les résultats du serveur. Rien trouvé : le dire.
- **Langue** : « Français / Español » au bas du menu et sur les pages de connexion ; effet immédiat, sans perdre la saisie.
- **Accueil** : bonjour, puis un raccourci par menu. L'état du système n'est montré qu'à l'administrateur.
- **Fiche dossier** : modèle réutilisable ; l'onglet ouvert est dans l'adresse. Aucun dossier n'existe : page d'exemple
  `/modele-dossier`, données fictives, en développement seulement, absente de la version construite.
- **Utilisateurs** : recherche et filtres conservés au retour d'une fiche.

## Onglets réservés (R9)
- Coûts et marge : Eden Bloom exige `prix-producteur` et `prix-intersocietes` ; Veggie X, `prix-intersocietes` et `prix-client`.
- Règlements : menu « Factures et règlements ». Les autres : toute personne ayant le menu Dossiers.

## Exclu
- Notifications et tâches sur l'accueil : L1-10. QR et écrans de station : lot 3. Chauffeur : lot 6. Dépôt de pièces : L1-05.
- Langue des factures : L7-01. E-mails : L1-10.

## Décisions (utilisateur, 29/12/2026)
- Menus des modules futurs visibles, « En préparation ». Tableau des menus accepté en entier.
- Le commercial Veggie X voit la marge de Veggie X. L'espagnol sera relu chez Veggie X, plus tard.

## Noms fixés (partagés par les tests et le code)
- `menus` : codes dans l'ordre du tableau, `dossiers`, `clients`, `commandes`, `achats`, `stocks`, `qualite`, `export`, `import`,
  `transport`, `finance`, `pilotage` ; adresse `/<code>`. Accueil et Utilisateurs sont ajoutés par l'écran. Vide sans société
  active, avant l'étape `connecte`, ou si la direction n'est donnée que dans une société.
- `src/droits/menus.ts` : `menusDe(roles, societe)`.
- `PUT /moi/langue` : 204. En cas d'échec, l'ancienne langue revient, avec un message.
- Langue affichée : compte, sinon `localStorage.langue`, sinon navigateur, sinon français ; `<html lang>` suit.
- Champ « Recherche globale » (« Búsqueda global ») ; `%` et `_` sont cherchés tels quels. Espaces du début et de la fin retirés avant de
  compter ; cherche n'importe où dans le nom ou l'e-mail, comptes désactivés compris, trié par nom puis e-mail. `sorte: 'utilisateur'` : titre = nom,
  détail = e-mail, ouvre `/utilisateurs/<id>`.
- `apps/web/src/FicheDossier.tsx` : `<FicheDossier moi titre onglets />`, `onglets = {resume, lignes, chronologie, pieces, anomalies,
  marge, reglements}` (contenu de chacun) ; adresse `?onglet=marge`. Onglet inconnu ou interdit : Résumé.
