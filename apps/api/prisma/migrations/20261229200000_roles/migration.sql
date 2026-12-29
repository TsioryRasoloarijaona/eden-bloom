-- CreateEnum
CREATE TYPE "role" AS ENUM ('achats', 'commercial', 'direction', 'finance', 'logistique', 'qualite', 'station');

-- CreateTable
CREATE TABLE "role_attribue" (
    "id" UUID NOT NULL,
    "appartenance_id" UUID NOT NULL,
    "role" "role" NOT NULL,
    "cree_le" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cree_par_id" UUID,

    CONSTRAINT "role_attribue_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "role_attribue_appartenance_id_role_key" ON "role_attribue"("appartenance_id", "role");

-- AddForeignKey
ALTER TABLE "role_attribue" ADD CONSTRAINT "role_attribue_appartenance_id_fkey" FOREIGN KEY ("appartenance_id") REFERENCES "appartenance"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_attribue" ADD CONSTRAINT "role_attribue_cree_par_id_fkey" FOREIGN KEY ("cree_par_id") REFERENCES "utilisateur"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
