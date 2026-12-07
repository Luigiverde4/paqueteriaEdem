-- CreateEnum
CREATE TYPE "PackageStatus" AS ENUM ('IN_STORAGE', 'DELIVERED', 'RETURNED');

-- CreateEnum
CREATE TYPE "EventType" AS ENUM ('RECEIVED', 'LOCATION_CHANGED', 'NOTIFIED', 'DELIVERED', 'RETURNED');

-- CreateTable
CREATE TABLE "Staff" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Staff_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Package" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "status" "PackageStatus" NOT NULL DEFAULT 'IN_STORAGE',
    "recipientName" TEXT NOT NULL,
    "recipientCompany" TEXT,
    "carrier" TEXT NOT NULL,
    "trackingNumber" TEXT,
    "description" TEXT,
    "location" TEXT NOT NULL,
    "labelPrintedAt" TIMESTAMP(3),
    "pickedUpByName" TEXT,
    "signature" BYTEA,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deliveredAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Package_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PackageEvent" (
    "id" SERIAL NOT NULL,
    "type" "EventType" NOT NULL,
    "details" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "packageId" INTEGER NOT NULL,
    "staffId" INTEGER NOT NULL,

    CONSTRAINT "PackageEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Staff_email_key" ON "Staff"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Package_code_key" ON "Package"("code");

-- CreateIndex
CREATE INDEX "Package_trackingNumber_idx" ON "Package"("trackingNumber");

-- CreateIndex
CREATE INDEX "Package_status_receivedAt_idx" ON "Package"("status", "receivedAt");

-- CreateIndex
CREATE INDEX "PackageEvent_packageId_createdAt_idx" ON "PackageEvent"("packageId", "createdAt");

-- AddForeignKey
ALTER TABLE "PackageEvent" ADD CONSTRAINT "PackageEvent_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "Package"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PackageEvent" ADD CONSTRAINT "PackageEvent_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "Staff"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
