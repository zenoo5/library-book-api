import bcrypt from "bcryptjs";
import type { Role } from "../generated/prisma/enums.js";
import { prisma } from "../db/prisma.js";
import { HttpError } from "../middleware/error-handler.js";
import { hashRefreshToken, issueTokenPair, verifyRefreshToken } from "../auth/tokens.js";

const BCRYPT_ROUNDS = 12;

export async function register(email: string, password: string) {
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  try {
    const user = await prisma.user.create({ data: { email, passwordHash } });
    return createSession(user.id, user.email, user.role);
  } catch (error) {
    if (isUniqueViolation(error)) throw new HttpError(409, "An account with this email already exists");
    throw error;
  }
}

export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, "Invalid email or password");
  }
  return createSession(user.id, user.email, user.role);
}

export async function refreshSession(token: string) {
  let claims;
  try {
    claims = verifyRefreshToken(token);
  } catch {
    throw new HttpError(401, "Invalid or expired refresh token");
  }

  const tokenHash = hashRefreshToken(token);
  const userId = claims.sub;
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new HttpError(401, "Invalid or expired refresh token");
  const next = issueTokenPair(user.id, user.role);

  try {
    await prisma.$transaction(async (transaction) => {
      const current = await transaction.refreshToken.updateMany({
        where: { tokenHash, userId, revokedAt: null, expiresAt: { gt: new Date() } },
        data: { revokedAt: new Date() },
      });
      if (current.count !== 1) throw new HttpError(401, "Invalid or expired refresh token");
      await transaction.refreshToken.create({
        data: { tokenHash: hashRefreshToken(next.refreshToken), userId, expiresAt: next.refreshExpiresAt },
      });
    });
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw error;
  }

  return { user: publicUser(user), accessToken: next.accessToken, refreshToken: next.refreshToken };
}

export async function logout(userId: string, jti: string, accessExpiresAt: Date, refreshToken?: string) {
  await prisma.$transaction(async (transaction) => {
    await transaction.revokedAccessToken.upsert({
      where: { jti },
      create: { jti, userId, expiresAt: accessExpiresAt },
      update: {},
    });
    if (refreshToken) {
      await transaction.refreshToken.updateMany({
        where: { tokenHash: hashRefreshToken(refreshToken), userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
  });
}

export async function createInitialAdmin(email: string, password: string) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new Error("That email already exists; the bootstrap command never changes an existing account.");
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  return prisma.user.create({ data: { email, passwordHash, role: "ADMIN" satisfies Role } });
}

async function createSession(userId: string, email: string, role: Role) {
  const tokens = issueTokenPair(userId, role);
  await prisma.refreshToken.create({
    data: { tokenHash: hashRefreshToken(tokens.refreshToken), userId, expiresAt: tokens.refreshExpiresAt },
  });
  return { user: { id: userId, email, role }, accessToken: tokens.accessToken, refreshToken: tokens.refreshToken };
}

function publicUser(user: { id: string; email: string; role: Role }) {
  return { id: user.id, email: user.email, role: user.role };
}

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}
