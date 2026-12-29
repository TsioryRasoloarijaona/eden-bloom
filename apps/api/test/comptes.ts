import { spawnSync } from 'node:child_process';
import { createHmac, randomInt, randomUUID } from 'node:crypto';
import { Agent } from 'node:http';
import { fileURLToPath } from 'node:url';
import type { INestApplication, ModuleMetadata } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { PrismaService } from '../src/prisma/prisma.service.js';
import { creerApp } from './outils.js';

const RACINE = fileURLToPath(new URL('../../..', import.meta.url));
/** Tout compte de test porte ce domaine : c'est lui que nettoyer() efface. */
const DOMAINE = 'erp-essai.test';

export const MINUTE = 60_000;
export const HEURE = 60 * MINUTE;
export const JOUR = 24 * HEURE;
export const MOT_DE_PASSE = 'Mot-de-passe-fictif-1';
export const ID_INCONNU = '00000000-0000-4000-8000-000000000000';

export const emailFictif = (nom = 'agent') =>
  `${nom}-${randomUUID().slice(0, 8)}@${DOMAINE}`;

export const estDeTest = (email: string) => email.endsWith(`@${DOMAINE}`);

export interface Personne {
  id: string;
  email: string;
  nom: string;
  motDePasse: string;
  secret?: string;
  dernierPas: number;
  codesSecours: string[];
}

export interface RoleAttribue {
  societe: string;
  role: string;
}

interface DemandeCompte {
  nom?: string;
  societes?: string[];
  roles?: RoleAttribue[];
  administrateur?: boolean;
  sensible?: boolean;
}

// --- Code à 6 chiffres (RFC 6238), recalculé ici sans le paquet testé ---

const PAS_MS = 30_000;

function totp(secret: string, pas: number): string {
  const bits = secret
    .split('')
    .map((c) =>
      'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
        .indexOf(c)
        .toString(2)
        .padStart(5, '0'),
    )
    .join('');
  const cle = Buffer.from(
    (bits.match(/.{8}/g) ?? []).map((octet) => parseInt(octet, 2)),
  );
  const compteur = Buffer.alloc(8);
  compteur.writeBigUInt64BE(BigInt(pas));
  const h = createHmac('sha1', cle).update(compteur).digest();
  const n = h.readUInt32BE(h[19] & 0xf) & 0x7fffffff;
  return String(n % 1_000_000).padStart(6, '0');
}

/** Fait avancer l'heure de l'application (Date), sans toucher aux minuteurs. */
export function avancer(ms: number) {
  vi.setSystemTime(Date.now() + ms);
}

/** Un code jamais servi : avance l'heure de 30 s s'il le faut. */
export function codeSuivant(p: Personne): string {
  if (Math.floor(Date.now() / PAS_MS) <= p.dernierPas) {
    avancer((p.dernierPas + 1) * PAS_MS - Date.now());
  }
  p.dernierPas = Math.floor(Date.now() / PAS_MS);
  return totp(p.secret!, p.dernierPas);
}

/** Six chiffres faux à coup sûr, même avec une tolérance de deux pas. */
export function mauvaisCode(p: Personne): string {
  const pas = Math.floor(Date.now() / PAS_MS);
  const bons = [-2, -1, 0, 1, 2].map((d) => totp(p.secret!, pas + d));
  return ['111111', '222222', '333333', '444444', '555555', '666666'].find(
    (c) => !bons.includes(c),
  )!;
}

// --- Navigateur ---

/** Toutes les réponses reçues par le fichier de test, pour y chercher des fuites. */
export const reponsesRecues: string[] = [];

type Reponse = request.Response;
type Methode = 'get' | 'post' | 'put' | 'patch' | 'delete';

/**
 * Un navigateur : ses cookies, son adresse 127.x.y.z. Une adresse par
 * navigateur : la limite d'essais d'un test n'en gêne jamais un autre.
 */
export class Navigateur {
  private readonly cookies = new Map<string, string>();
  private readonly agent = new Agent({
    localAddress: `127.${randomInt(1, 255)}.${randomInt(0, 255)}.${randomInt(2, 255)}`,
  });

  constructor(private readonly app: INestApplication<App>) {}

  async appeler(
    methode: Methode,
    chemin: string,
    corps?: object,
    entetes: Record<string, string> = {},
  ): Promise<Reponse> {
    const demande = request(this.app.getHttpServer())
      [methode](chemin)
      .agent(this.agent)
      .set(entetes);
    if (this.cookies.size > 0) {
      void demande.set(
        'Cookie',
        [...this.cookies].map(([nom, valeur]) => `${nom}=${valeur}`).join('; '),
      );
    }
    const reponse = await demande.send(corps);
    this.retenir(cookiesPoses(reponse));
    reponsesRecues.push(reponse.text ?? '');
    return reponse;
  }

  lire = (chemin: string): Promise<Reponse> => this.appeler('get', chemin);
  poster = (chemin: string, corps?: object): Promise<Reponse> =>
    this.appeler('post', chemin, corps);

  /** Un voleur qui aurait copié les cookies à cet instant. */
  copier(): Navigateur {
    const copie = new Navigateur(this.app);
    this.cookies.forEach((valeur, nom) => copie.cookies.set(nom, valeur));
    return copie;
  }

  private retenir(poses: string[]) {
    for (const pose of poses) {
      const [paire] = pose.split(';');
      const nom = paire.slice(0, paire.indexOf('=')).trim();
      const valeur = paire.slice(paire.indexOf('=') + 1);
      if (valeur === '' || /max-age=0\b/i.test(pose)) this.cookies.delete(nom);
      else this.cookies.set(nom, valeur);
    }
  }
}

export const cookiesPoses = (reponse: Reponse): string[] =>
  (reponse.headers['set-cookie'] as unknown as string[] | undefined) ?? [];

// --- Banc d'essai ---

/** La vraie commande, sur la base de test (les variables du test priment sur .env). */
export function adminCreer(email: string, nom: string) {
  // shell : sous Windows, pnpm est un script .cmd. Valeurs fixées par les tests.
  const { status, stdout, stderr } = spawnSync(
    `pnpm admin:creer ${email} "${nom}"`,
    { cwd: RACINE, shell: true, encoding: 'utf8' },
  );
  return { code: status, sortie: stdout + stderr };
}

export function jetonDuLien(lien: string): string {
  const jeton = /#jeton=([^\s&"']+)/.exec(lien)?.[1];
  expect(jeton, 'le lien doit contenir #jeton=…').toBeTruthy();
  return decodeURIComponent(jeton!);
}

export class Banc {
  private constructor(
    readonly app: INestApplication<App>,
    readonly base: PrismaService,
    public racine: Personne,
  ) {}

  private sessionAdmin?: Navigateur;

  /** Application neuve et premier administrateur, prêt à travailler. */
  static async ouvrir(
    complement?: () => Promise<ModuleMetadata>,
  ): Promise<Banc> {
    const app = await creerApp({}, { hachageRapide: true, complement });
    try {
      const { PrismaService } = await import('../src/prisma/prisma.service.js');
      const base = app.get(PrismaService);
      await nettoyer(base); // restes d'une suite interrompue
      await app.listen(0);

      const email = emailFictif('racine');
      const { code, sortie } = adminCreer(email, 'Racine Fictive');
      expect(code, sortie).toBe(0);

      vi.useFakeTimers({ toFake: ['Date'], now: Date.now() });
      const banc = new Banc(app, base, {
        id: '',
        email,
        nom: 'Racine Fictive',
        motDePasse: MOT_DE_PASSE,
        dernierPas: 0,
        codesSecours: [],
      });
      await banc.activer(jetonDuLien(sortie));
      const moi = await (await banc.admin()).lire('/moi');
      banc.racine.id = moi.body.id;
      return banc;
    } catch (erreur) {
      vi.useRealTimers();
      await app.close();
      throw erreur;
    }
  }

  async fermer() {
    vi.useRealTimers();
    await nettoyer(this.base);
    await this.app.close();
  }

  navigateur = () => new Navigateur(this.app);

  /** Session de l'administrateur racine, rouverte si l'heure l'a fermée. */
  async admin(): Promise<Navigateur> {
    const moi = await this.sessionAdmin?.lire('/moi');
    if (moi?.status !== 200) {
      this.sessionAdmin = await this.connecter(this.racine);
    }
    return this.sessionAdmin!;
  }

  /** Changer d'administrateur racine, quand un test a désactivé l'ancien. */
  remplacerRacine(personne: Personne) {
    this.racine = personne;
    this.sessionAdmin = undefined;
  }

  async activer(jeton: string, motDePasse = MOT_DE_PASSE) {
    const reponse = await this.navigateur().poster('/activation', {
      jeton,
      motDePasse,
    });
    expect(reponse.status, reponse.text).toBe(204);
  }

  /** Compte créé par l'administrateur, pas encore activé. */
  async inviter(demande: DemandeCompte = {}) {
    const email = emailFictif();
    const nom = demande.nom ?? 'Agent Fictif';
    const reponse = await (
      await this.admin()
    ).poster('/utilisateurs', {
      email,
      nom,
      societes: ['EB'],
      administrateur: false,
      sensible: false,
      ...demande,
    });
    expect(reponse.status, reponse.text).toBe(201);
    const personne: Personne = {
      id: reponse.body.utilisateur.id,
      email,
      nom,
      motDePasse: MOT_DE_PASSE,
      dernierPas: 0,
      codesSecours: [],
    };
    return {
      personne,
      jeton: jetonDuLien(reponse.body.lienActivation),
      corps: reponse.body,
    };
  }

  /** Compte créé et activé. */
  async compte(demande: DemandeCompte = {}): Promise<Personne> {
    const { personne, jeton } = await this.inviter(demande);
    await this.activer(jeton, personne.motDePasse);
    return personne;
  }

  /** Premier facteur seulement. */
  async identifier(p: Personne, etape: string, nav = this.navigateur()) {
    const reponse = await nav.poster('/connexion', {
      email: p.email,
      motDePasse: p.motDePasse,
    });
    expect(reponse.status, reponse.text).toBe(200);
    expect(reponse.body).toEqual({ etape });
    return nav;
  }

  /** Connexion complète ; configure le code s'il est exigé et absent. */
  async connecter(p: Personne, nav = this.navigateur()): Promise<Navigateur> {
    const { status, body, text } = await nav.poster('/connexion', {
      email: p.email,
      motDePasse: p.motDePasse,
    });
    expect(status, text).toBe(200);
    if (body.etape === 'configurer-code') await this.configurerCode(p, nav);
    if (body.etape === 'code') {
      const reponse = await nav.poster('/connexion/code', {
        code: codeSuivant(p),
      });
      expect(reponse.status, reponse.text).toBe(200);
      expect(reponse.body).toEqual({ etape: 'connecte' });
    }
    return nav;
  }

  async configurerCode(
    p: Personne,
    nav: Navigateur,
  ): Promise<{ preparation: Reponse; confirmation: Reponse }> {
    const preparation = await nav.poster('/moi/code/preparer');
    expect(preparation.status, preparation.text).toBe(200);
    p.secret = preparation.body.secret as string;
    p.dernierPas = 0;
    const confirmation = await nav.poster('/moi/code/confirmer', {
      code: codeSuivant(p),
    });
    expect(confirmation.status, confirmation.text).toBe(200);
    p.codesSecours = confirmation.body.codesSecours;
    return { preparation, confirmation };
  }

  async fiche(id: string) {
    const reponse = await (await this.admin()).lire(`/utilisateurs/${id}`);
    expect(reponse.status, reponse.text).toBe(200);
    return reponse.body;
  }

  /** PATCH par l'administrateur, avec la version à jour. */
  async modifier(id: string, champs: object): Promise<Reponse> {
    const { version } = await this.fiche(id);
    return (await this.admin()).appeler('patch', `/utilisateurs/${id}`, {
      version,
      ...champs,
    });
  }

  async nouveauLien(id: string): Promise<string> {
    const reponse = await (
      await this.admin()
    ).poster(`/utilisateurs/${id}/lien`);
    expect(reponse.status, reponse.text).toBe(200);
    return jetonDuLien(reponse.body.lienActivation);
  }
}

// --- Base ---

/** Toutes les lignes de toutes les tables, une par une. */
export async function lignesDeLaBase(base: PrismaService) {
  const tables = await base.$queryRaw<{ nom: string }[]>`
    SELECT table_name::text AS nom FROM information_schema.tables
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
      AND table_name <> '_prisma_migrations'`;
  const lignes: { table: string; texte: string }[] = [];
  for (const { nom } of tables) {
    const contenu = await base.$queryRawUnsafe<{ texte: string }[]>(
      `SELECT to_jsonb(t)::text AS texte FROM "${nom}" t`,
    );
    lignes.push(...contenu.map(({ texte }) => ({ table: nom, texte })));
  }
  return lignes;
}

/**
 * Efface les comptes de test et ce qui en dépend, quelles que soient les
 * tables techniques. « replica » suspend les clés étrangères le temps du bloc.
 */
async function nettoyer(base: PrismaService) {
  await base.$executeRawUnsafe(`
    DO $$
    DECLARE lien record;
    BEGIN
      IF to_regclass('utilisateur') IS NULL THEN RETURN; END IF;
      PERFORM set_config('session_replication_role', 'replica', true);
      -- D'abord ce qui dépend d'une appartenance (les rôles).
      FOR lien IN
        SELECT c.conrelid::regclass AS nom, a.attname AS colonne,
          cible.attname AS visee
        FROM pg_constraint c
        JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
        JOIN pg_attribute cible
          ON cible.attrelid = c.confrelid AND cible.attnum = c.confkey[1]
        WHERE c.contype = 'f' AND c.confrelid = to_regclass('appartenance')
      LOOP
        EXECUTE format(
          'DELETE FROM %s WHERE %I IN (SELECT %I FROM appartenance WHERE utilisateur_id IN
            (SELECT id FROM utilisateur WHERE email ILIKE %L))',
          lien.nom, lien.colonne, lien.visee, '%@${DOMAINE}');
      END LOOP;
      FOR lien IN
        SELECT c.conrelid::regclass AS nom, a.attname AS colonne
        FROM pg_constraint c
        JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
        WHERE c.contype = 'f' AND c.confrelid = 'utilisateur'::regclass
          AND c.conrelid NOT IN ('utilisateur'::regclass, 'societe'::regclass)
      LOOP
        EXECUTE format(
          'DELETE FROM %s WHERE %I IN (SELECT id FROM utilisateur WHERE email ILIKE %L)',
          lien.nom, lien.colonne, '%@${DOMAINE}');
      END LOOP;
      DELETE FROM utilisateur WHERE email ILIKE '%@${DOMAINE}';
    END $$`);
}
