# Stack et infrastructure

Choisies le 28/12/2026. But : simple à développer, tout en TypeScript, et assez cadré pour que l'IA fasse peu d'erreurs.

## Stack
| Besoin | Choix | Raison |
|---|---|---|
| Langage | TypeScript strict, Node 24, pnpm (un seul dépôt) | une fonctionnalité = une PR, de la base aux écrans |
| API | NestJS, REST JSON, OpenAPI | même structure pour chaque module |
| Base | PostgreSQL 18 + **Prisma 7, version bloquée** | la version 8 s'installe par défaut (sortie en 8.0.1) ; y passer se décide |
| Validation | Zod | une règle sert à vérifier et à typer |
| Écrans | React, Vite, Tailwind ; français et espagnol | connus de l'équipe |
| Lien écrans ↔ API | client **généré** depuis l'OpenAPI | aucun type recopié à la main |
| Tâches de fond | pg-boss, dans PostgreSQL | pas de Redis à gérer |
| Tests | Vitest, puis Playwright pour les parcours | |

Structure visée : `apps/api`, `apps/web`, `packages/` (client généré, types communs).

Le cahier proposait Django et Next.js, en précisant que ce choix n'était pas validé (ARC-01).

## Règles techniques
- Montants et poids en `Decimal`, jamais en nombre flottant (§13).
- Dates en UTC, affichées en heure du Maroc ou d'Espagne (ARC-02).
- UUID, société, dates, auteur, statut et version sur chaque table transactionnelle (ARC-02).
- Cloisonnement par société vérifié côté serveur, avec un test de refus par entité.
- Réservation de stock dans une transaction avec verrou (ST-04).

## Fichiers (bucket)
- Le code passe par un seul service `Stockage`, avec deux versions : **dossier local** en développement, **S3** en production.
- **Aucun bucket en local.** À configurer seulement sur le serveur ; premier ticket concerné : L1-05.
- PostgreSQL garde la fiche du fichier (dossier, version, auteur, empreinte) ; le bucket garde le contenu, privé, avec liens expirants.
- Le vrai stockage se teste dans un bucket de recette avant la production.

## Production : un VPS dédié (autre que `vps-ayad`)
```
VPS ── Caddy (seul point d'entrée public, HTTPS)
    ├─ Docker : ERP, autre application
    ├─ PostgreSQL 18, installé directement : une base et un utilisateur par application
    └─ SeaweedFS (S3), installé directement : buckets erp-prod et erp-recette
```
- PostgreSQL est partagé par au moins deux applications : limiter les connexions de chacune ; aucun accès depuis Internet.
- SeaweedFS est retenu mais **pas encore testé** ; MinIO est écarté, sa version gratuite n'est plus maintenue.
- Sauvegarde chaque nuit de la base **et** des fichiers chez un autre hébergeur : même disque = même panne.
  Objectifs du cahier : 24 h de perte au plus, redémarrage en 8 h (§17), avec un test de restauration.

## Développement
- PostgreSQL 18 déjà présent sur la machine (`localhost:5432`) ; base à créer : `erp_dev`. Docker n'est pas nécessaire.
- Ports locaux : API 3100, écrans 5180 (l'Atelier les surveille et lance `pnpm dev` dans `apps/api` et `apps/web`).
- Aucun secret dans le dépôt ni dans une conversation.

## Reste à savoir
- VPS : mémoire, processeurs, disque, version de Linux, déjà en service ou vide.
- La deuxième application, et si elle utilise déjà PostgreSQL.
- Nom et visibilité du dépôt GitHub ; qui fusionne les PR.
