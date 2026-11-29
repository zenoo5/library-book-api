CREATE TYPE "LibraryRole" AS ENUM ('USER', 'ADMIN');

CREATE TABLE "LibraryUser" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "LibraryRole" NOT NULL DEFAULT 'USER',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LibraryUser_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "LibraryRefreshToken" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LibraryRefreshToken_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "LibraryRevokedAccessToken" (
    "jti" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LibraryRevokedAccessToken_pkey" PRIMARY KEY ("jti")
);

CREATE UNIQUE INDEX "LibraryUser_email_key" ON "LibraryUser"("email");
CREATE UNIQUE INDEX "LibraryRefreshToken_tokenHash_key" ON "LibraryRefreshToken"("tokenHash");
CREATE INDEX "LibraryRefreshToken_userId_idx" ON "LibraryRefreshToken"("userId");
CREATE INDEX "LibraryRefreshToken_expiresAt_idx" ON "LibraryRefreshToken"("expiresAt");
CREATE INDEX "LibraryRevokedAccessToken_expiresAt_idx" ON "LibraryRevokedAccessToken"("expiresAt");

ALTER TABLE "LibraryRefreshToken"
  ADD CONSTRAINT "LibraryRefreshToken_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "LibraryUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "LibraryRevokedAccessToken"
  ADD CONSTRAINT "LibraryRevokedAccessToken_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "LibraryUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;
