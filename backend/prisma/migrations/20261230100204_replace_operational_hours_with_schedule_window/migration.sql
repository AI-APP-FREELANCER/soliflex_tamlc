/*
  Warnings:

  - You are about to drop the column `operationalDaysPerWeek` on the `MaintenanceAsset` table. All the data in the column will be lost.
  - You are about to drop the column `operationalHoursPerDay` on the `MaintenanceAsset` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "maintenance_inventory"."MaintenanceAsset" DROP COLUMN "operationalDaysPerWeek",
DROP COLUMN "operationalHoursPerDay",
ADD COLUMN     "operationalDays" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
ADD COLUMN     "operationalEndTime" TEXT,
ADD COLUMN     "operationalStartTime" TEXT;
