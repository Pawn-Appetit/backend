import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { DomainError, type DomainErrorType } from "../domain/errors";
import { InfrastructureError, type InfrastructureErrorType } from "../infrastructure/errors";

function getErrorStatus(code: DomainErrorType | InfrastructureErrorType): ContentfulStatusCode {
  const statusMap: Record<DomainErrorType | InfrastructureErrorType, ContentfulStatusCode> = {
    INVALID_PLATFORM: 400,
    INVALID_ARCHITECTURE: 400,
    NO_RELEASES_FOUND: 404,
    REPOSITORY_NOT_FOUND: 404,
    GITHUB_API_ERROR: 500,
  };
  return statusMap[code] ?? 500;
}

export function handleError(err: unknown, c: Context) {
  console.error("Application error:", err);

  if (err instanceof DomainError) {
    const status = getErrorStatus(err.code);
    return c.json({ success: false, error: { code: err.code, message: err.message, data: err.data } }, status);
  }

  if (err instanceof InfrastructureError) {
    const status = getErrorStatus(err.type);
    return c.json({ success: false, error: { code: err.type, message: err.message, data: err.originalError } }, status);
  }

  let message: string;
  if (err instanceof Error) {
    message = err.message;
  } else if (typeof err === "string") {
    message = err;
  } else {
    console.error("An unknown error occurred", err);
    message = "An unknown error occurred";
  }

  return c.json({ success: false, error: { code: "INTERNAL_ERROR", message } }, 500);
}
