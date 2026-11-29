import { createHash, randomUUID } from "node:crypto";
import jwt, { type JwtPayload } from "jsonwebtoken";

const ACCESS_TTL_SECONDS = 15 * 60;
const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60;

export type TokenPair = {
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: Date;
};

export type VerifiedToken = JwtPayload & {
  sub: string;
  jti: string;
  tokenType: "access" | "refresh";
  role?: "USER" | "ADMIN";
};

export function validateAuthConfiguration(): void {
  getSecret("JWT_ACCESS_SECRET");
  getSecret("JWT_REFRESH_SECRET");
}

export function issueTokenPair(userId: string, role: "USER" | "ADMIN"): TokenPair {
  const accessToken = jwt.sign(
    { tokenType: "access", role },
    getSecret("JWT_ACCESS_SECRET"),
    { algorithm: "HS256", subject: userId, jwtid: randomUUID(), expiresIn: ACCESS_TTL_SECONDS },
  );
  const refreshExpiresAt = new Date(Date.now() + REFRESH_TTL_SECONDS * 1000);
  const refreshToken = jwt.sign(
    { tokenType: "refresh" },
    getSecret("JWT_REFRESH_SECRET"),
    { algorithm: "HS256", subject: userId, jwtid: randomUUID(), expiresIn: REFRESH_TTL_SECONDS },
  );
  return { accessToken, refreshToken, refreshExpiresAt };
}

export function verifyAccessToken(token: string): VerifiedToken {
  return verifyToken(token, getSecret("JWT_ACCESS_SECRET"), "access");
}

export function verifyRefreshToken(token: string): VerifiedToken {
  return verifyToken(token, getSecret("JWT_REFRESH_SECRET"), "refresh");
}

export function hashRefreshToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function verifyToken(token: string, secret: string, tokenType: VerifiedToken["tokenType"]): VerifiedToken {
  const payload = jwt.verify(token, secret, { algorithms: ["HS256"] });
  if (typeof payload === "string" || payload.tokenType !== tokenType || !payload.sub || !payload.jti || !payload.exp) {
    throw new Error("Invalid token");
  }
  if (tokenType === "access" && payload.role !== "USER" && payload.role !== "ADMIN") {
    throw new Error("Invalid token");
  }
  return payload as VerifiedToken;
}

function getSecret(name: "JWT_ACCESS_SECRET" | "JWT_REFRESH_SECRET"): string {
  const secret = process.env[name];
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error(`${name} must be set to at least 32 bytes`);
  }
  return secret;
}
