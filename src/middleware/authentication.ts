import type { RequestHandler } from "express";
import { verifyAccessToken } from "../auth/tokens.js";
import { HttpError } from "./error-handler.js";
import { prisma } from "../db/prisma.js";

export const authenticate: RequestHandler = async (request, _response, next) => {
  const authorization = request.header("authorization");
  const match = authorization?.match(/^Bearer\s+(.+)$/i);
  const rawToken = match?.[1];
  if (!rawToken) throw new HttpError(401, "Authentication required");

  let token;
  try {
    token = verifyAccessToken(rawToken);
  } catch {
    throw new HttpError(401, "Invalid or expired access token");
  }

  const revoked = await prisma.revokedAccessToken.findUnique({ where: { jti: token.jti } });
  if (revoked) throw new HttpError(401, "Access token has been revoked");

  request.auth = {
    userId: token.sub,
    role: token.role!,
    jti: token.jti,
    expiresAt: new Date(token.exp! * 1000),
  };
  next();
};

export function requireRole(...roles: Array<"USER" | "ADMIN">): RequestHandler {
  return (request, _response, next) => {
    if (!request.auth) return next(new HttpError(401, "Authentication required"));
    if (!roles.includes(request.auth.role)) return next(new HttpError(403, "Insufficient permissions"));
    next();
  };
}
