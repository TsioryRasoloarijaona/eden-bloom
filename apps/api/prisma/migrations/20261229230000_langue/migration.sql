-- CreateEnum
CREATE TYPE "langue" AS ENUM ('es', 'fr');

-- AlterTable
ALTER TABLE "utilisateur" ADD COLUMN "langue" "langue";
