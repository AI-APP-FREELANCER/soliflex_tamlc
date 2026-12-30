-- CreateEnum
CREATE TYPE "tms"."OperationalSchedule" AS ENUM ('ALWAYS', 'CUSTOM');

-- AlterTable
ALTER TABLE "maintenance_inventory"."MaintenanceAsset" ADD COLUMN     "operationalDaysPerWeek" DOUBLE PRECISION,
ADD COLUMN     "operationalHoursPerDay" DOUBLE PRECISION,
ADD COLUMN     "operationalSchedule" "tms"."OperationalSchedule" NOT NULL DEFAULT 'ALWAYS';
