import type { Request, Response } from "express";
import { credentialsSchema, logoutSchema, refreshSchema } from "../auth/schemas.js";
import * as authService from "../services/auth.service.js";
import { HttpError } from "../middleware/error-handler.js";

export async function register(request: Request, response: Response): Promise<void> {
  const parsed = credentialsSchema.safeParse(request.body);
  if (!parsed.success) throw new HttpError(400, "Invalid registration data", parsed.error.issues);
  response.status(201).json(await authService.register(parsed.data.email, parsed.data.password));
}

export async function login(request: Request, response: Response): Promise<void> {
  const parsed = credentialsSchema.safeParse(request.body);
  if (!parsed.success) throw new HttpError(400, "Invalid login data", parsed.error.issues);
  response.status(200).json(await authService.login(parsed.data.email, parsed.data.password));
}

export async function refresh(request: Request, response: Response): Promise<void> {
  const parsed = refreshSchema.safeParse(request.body);
  if (!parsed.success) throw new HttpError(400, "Invalid refresh request", parsed.error.issues);
  response.status(200).json(await authService.refreshSession(parsed.data.refreshToken));
}

export async function logout(request: Request, response: Response): Promise<void> {
  const parsed = logoutSchema.safeParse(request.body ?? {});
  if (!parsed.success) throw new HttpError(400, "Invalid logout request", parsed.error.issues);
  const auth = request.auth!;
  await authService.logout(auth.userId, auth.jti, auth.expiresAt, parsed.data.refreshToken);
  response.status(204).end();
}
