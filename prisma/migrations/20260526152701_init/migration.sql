-- CreateEnum
CREATE TYPE "ADMIN_ROLE" AS ENUM ('SUPER_ADMIN', 'DATA_ENTRY_ADMIN');

-- CreateTable
CREATE TABLE "Users" (
    "id" VARCHAR(255) NOT NULL,
    "loginId" VARCHAR(255) NOT NULL,
    "name" TEXT NOT NULL,
    "avatar" TEXT,
    "email" VARCHAR(255),
    "password" TEXT NOT NULL,
    "encryptPassword" TEXT NOT NULL,
    "phoneNumber" TEXT,
    "role" "ADMIN_ROLE" NOT NULL DEFAULT 'DATA_ENTRY_ADMIN',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(6),

    CONSTRAINT "Users_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Users_loginId_key" ON "Users"("loginId");

-- CreateIndex
CREATE UNIQUE INDEX "Users_email_key" ON "Users"("email");
