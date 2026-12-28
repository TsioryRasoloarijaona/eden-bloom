# 8. Transport, délais et chaîne du froid

## TR-01 — Organisation des missions

Chaque mission porte le transporteur, chauffeur, téléphone, immatriculations, remorque, coût et devise, contrat, assurance/document pertinent, origine, destination(s), créneaux clients, date/heure de départ et ETA (heure estimée d’arrivée). Affecter des arrêts avec quantités et BL propres.

## TR-02 — Suivi opérationnel P1

| **Jalon** | **Donnée et action** |
|----|----|
| Chargement / départ | Heure prévue et réelle, photos, scellé, température de départ. |
| Port / douane | Arrivée, début et fin d’attente, dédouanement, motif de blocage. |
| En transit | Dernière position déclarée, date de mise à jour, ETA actualisée. |
| Arrivée client | Heure prévue, réelle et attente déchargement. |
| Livraison | Quantités, heure, température si requise, réserves et preuve. |
| Incident | Retard, panne, froid, douane, refus ; responsable, action et échéance. |

## TR-03 — GPS et capteurs P2

Connecter l’API du prestataire de géolocalisation si autorisée, ou application/lien chauffeur avec consentement et permissions. Afficher source, dernier signal, fraîcheur et précision ; pas de position inventée lorsque hors connexion. Capteurs frigorifiques selon équipement, données, seuils et fréquence validés.

## TR-04 — Pilotage

ETA par arrêt comparée au créneau promis ; alerte si risque ou dépassement du seuil configurable. Notifier commercial et logistique, journaliser nouvelle ETA et information client. Évaluer transporteurs : ponctualité, retard médian/moyen, coût par kg et camion, litiges, BL récupérés dans le délai. Aucune donnée de localisation hors mission sans base validée.

