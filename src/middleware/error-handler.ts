import type { ErrorRequestHandler, NextFunction, Request, Response } from "express";

export class HttpError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export function notFoundHandler(_request: Request, _response: Response, next: NextFunction): void {
  next(new HttpError(404, "Endpoint not found"));
}

export const errorHandler: ErrorRequestHandler = (error: unknown, _request, response, _next) => {
  if (error instanceof HttpError) {
    response.status(error.statusCode).json({
      error: {
        message: error.message,
        ...(error.details === undefined ? {} : { details: error.details }),
      },
    });
    return;
  }

  if (isClientInputError(error)) {
    response.status(400).json({ error: { message: "Invalid request body" } });
    return;
  }

  console.error("Unexpected server error:", error);
  response.status(500).json({ error: { message: "Internal server error" } });
};

function isClientInputError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const candidate = error as { status?: unknown; statusCode?: unknown; type?: unknown };
  return candidate.status === 400 || candidate.statusCode === 400 || candidate.type === "entity.parse.failed";
}
