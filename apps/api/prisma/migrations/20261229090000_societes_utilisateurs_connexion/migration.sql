-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "code_societe" AS ENUM ('EB', 'VX');

-- CreateEnum
CREATE TYPE "etat_mfa" AS ENUM ('pending', 'verified');

-- CreateTable
CREATE TABLE "societe" (
    "id" UUID NOT NULL,
    "code" "code_societe" NOT NULL,
    "nom" TEXT NOT NULL,
    "pays" TEXT NOT NULL,
    "fuseau_horaire" TEXT NOT NULL,
    "cree_le" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "modifie_le" TIMESTAMPTZ(3) NOT NULL,
    "cree_par_id" UUID,
    "modifie_par_id" UUID,

    CONSTRAINT "societe_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "utilisateur" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "mot_de_passe_hache" TEXT,
    "actif" BOOLEAN NOT NULL DEFAULT true,
    "administrateur" BOOLEAN NOT NULL DEFAULT false,
    "sensible" BOOLEAN NOT NULL DEFAULT false,
    "version" INTEGER NOT NULL DEFAULT 1,
    "generation" INTEGER NOT NULL DEFAULT 1,
    "cree_le" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "modifie_le" TIMESTAMPTZ(3) NOT NULL,
    "cree_par_id" UUID,
    "modifie_par_id" UUID,

    CONSTRAINT "utilisateur_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appartenance" (
    "id" UUID NOT NULL,
    "utilisateur_id" UUID NOT NULL,
    "societe_id" UUID NOT NULL,
    "cree_le" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "modifie_le" TIMESTAMPTZ(3) NOT NULL,
    "cree_par_id" UUID,
    "modifie_par_id" UUID,

    CONSTRAINT "appartenance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "session" (
    "id" TEXT NOT NULL,
    "utilisateur_id" UUID NOT NULL,
    "creee_le" TIMESTAMPTZ(3) NOT NULL,
    "expire_le" TIMESTAMPTZ(3) NOT NULL,
    "derniere_activite_le" TIMESTAMPTZ(3) NOT NULL,
    "mfa" "etat_mfa",
    "generation" INTEGER NOT NULL,
    "societe_id" UUID,

    CONSTRAINT "session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lien_activation" (
    "utilisateur_id" UUID NOT NULL,
    "empreinte" TEXT NOT NULL,
    "expire_le" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "lien_activation_pkey" PRIMARY KEY ("utilisateur_id")
);

-- CreateTable
CREATE TABLE "code_telephone" (
    "utilisateur_id" UUID NOT NULL,
    "secret" TEXT NOT NULL,
    "confirme" BOOLEAN NOT NULL,
    "dernier_pas" INTEGER,

    CONSTRAINT "code_telephone_pkey" PRIMARY KEY ("utilisateur_id")
);

-- CreateTable
CREATE TABLE "code_secours" (
    "utilisateur_id" UUID NOT NULL,
    "empreinte" TEXT NOT NULL,

    CONSTRAINT "code_secours_pkey" PRIMARY KEY ("utilisateur_id","empreinte")
);

-- CreateTable
CREATE TABLE "echec" (
    "id" BIGSERIAL NOT NULL,
    "cle" TEXT NOT NULL,
    "le" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "echec_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "societe_code_key" ON "societe"("code");

-- CreateIndex
CREATE UNIQUE INDEX "utilisateur_email_key" ON "utilisateur"("email");

-- CreateIndex
CREATE UNIQUE INDEX "appartenance_utilisateur_id_societe_id_key" ON "appartenance"("utilisateur_id", "societe_id");

-- CreateIndex
CREATE INDEX "session_utilisateur_id_idx" ON "session"("utilisateur_id");

-- CreateIndex
CREATE INDEX "session_expire_le_idx" ON "session"("expire_le");

-- CreateIndex
CREATE UNIQUE INDEX "lien_activation_empreinte_key" ON "lien_activation"("empreinte");

-- CreateIndex
CREATE INDEX "echec_cle_le_idx" ON "echec"("cle", "le");

-- CreateIndex
CREATE INDEX "echec_le_idx" ON "echec"("le");

-- AddForeignKey
ALTER TABLE "societe" ADD CONSTRAINT "societe_cree_par_id_fkey" FOREIGN KEY ("cree_par_id") REFERENCES "utilisateur"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "societe" ADD CONSTRAINT "societe_modifie_par_id_fkey" FOREIGN KEY ("modifie_par_id") REFERENCES "utilisateur"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "utilisateur" ADD CONSTRAINT "utilisateur_cree_par_id_fkey" FOREIGN KEY ("cree_par_id") REFERENCES "utilisateur"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "utilisateur" ADD CONSTRAINT "utilisateur_modifie_par_id_fkey" FOREIGN KEY ("modifie_par_id") REFERENCES "utilisateur"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appartenance" ADD CONSTRAINT "appartenance_utilisateur_id_fkey" FOREIGN KEY ("utilisateur_id") REFERENCES "utilisateur"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appartenance" ADD CONSTRAINT "appartenance_societe_id_fkey" FOREIGN KEY ("societe_id") REFERENCES "societe"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appartenance" ADD CONSTRAINT "appartenance_cree_par_id_fkey" FOREIGN KEY ("cree_par_id") REFERENCES "utilisateur"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appartenance" ADD CONSTRAINT "appartenance_modifie_par_id_fkey" FOREIGN KEY ("modifie_par_id") REFERENCES "utilisateur"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "session" ADD CONSTRAINT "session_utilisateur_id_fkey" FOREIGN KEY ("utilisateur_id") REFERENCES "utilisateur"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "session" ADD CONSTRAINT "session_societe_id_fkey" FOREIGN KEY ("societe_id") REFERENCES "societe"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lien_activation" ADD CONSTRAINT "lien_activation_utilisateur_id_fkey" FOREIGN KEY ("utilisateur_id") REFERENCES "utilisateur"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "code_telephone" ADD CONSTRAINT "code_telephone_utilisateur_id_fkey" FOREIGN KEY ("utilisateur_id") REFERENCES "utilisateur"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "code_secours" ADD CONSTRAINT "code_secours_utilisateur_id_fkey" FOREIGN KEY ("utilisateur_id") REFERENCES "utilisateur"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Ce que Prisma ne sait pas décrire.

ALTER TABLE "utilisateur"
  ADD CONSTRAINT "utilisateur_email_minuscules" CHECK ("email" = lower("email")),
  ADD CONSTRAINT "utilisateur_administrateur_sensible" CHECK ("sensible" OR NOT "administrateur");

-- R1 : les deux sociétés existent dès l'installation.
INSERT INTO "societe" ("id", "code", "nom", "pays", "fuseau_horaire", "modifie_le") VALUES
  (gen_random_uuid(), 'EB', 'Eden Bloom', 'MA', 'Africa/Casablanca', now()),
  (gen_random_uuid(), 'VX', 'Veggie X', 'ES', 'Europe/Madrid', now());
