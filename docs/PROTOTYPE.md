# Le prototype en ligne

- En ligne : https://eden-bloom-veggie-x-erp.elegantcanal32.chatgpt.site
- Copie locale du 28/12/2026 : `reference/prototype/index.html` (données gardées dans le navigateur).

**Il ne fait pas foi.** Il sert d'idée d'écrans et de parcours. En cas d'écart, le cahier gagne (décision du 28/12/2026).
Ne pas reprendre son code.

## Ce qu'il montre
- 19 écrans : tableau de bord, dossiers, documents et remises, messagerie, commandes, clients, achats, station, agréage, analyses,
  stocks, export, transport, import, livraisons, factures, factoring, rentabilité, paramètres.
- Un dossier à 11 onglets : synthèse, commande et achats, station et stock, agréage, analyses, export, transport, import,
  livraison, finance, documents ; avec un circuit de 13 étapes.
- Style : menu latéral vert foncé, accent vert clair, cartes blanches, pastilles de statut.

## Écarts constatés avec le cahier
| Prototype | Cahier |
|---|---|
| Un dossier = un produit, un client, un lot, un camion | Relations multiples (REF-02, REF-03) |
| Aucune connexion ; la vue Veggie X affiche les prix producteurs | Droits par rôle et société (§16, T08) |
| « Départ autorisé » et « Sortie confirmée » enregistrables sans analyse validée | Départ refusé (EXP-02, T03) |
| 5 opérations actives annoncées, 6 comptées dans le détail | – (bug d'affichage) |
