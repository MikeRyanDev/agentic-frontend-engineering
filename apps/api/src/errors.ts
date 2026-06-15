import { ZodError } from "zod";

import { DomainError } from "@afe/domain";

export class ApiError extends Error {
  /** Creates an HTTP-facing error with a stable status code. */
  public constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Converts unknown errors into a stable JSON API error payload. */
export function toHttpError(error: unknown): { readonly statusCode: number; readonly body: unknown } {
  if (error instanceof ApiError) {
    return {
      statusCode: error.statusCode,
      body: {
        error: error.code,
        message: error.message
      }
    };
  }

  if (error instanceof DomainError) {
    const statusCode = getDomainStatusCode(error.code);

    return {
      statusCode,
      body: {
        error: error.code,
        message: error.message
      }
    };
  }

  if (error instanceof ZodError) {
    return {
      statusCode: 400,
      body: {
        error: "VALIDATION_ERROR",
        message: "Request validation failed.",
        issues: error.issues
      }
    };
  }

  return {
    statusCode: 500,
    body: {
      error: "INTERNAL_SERVER_ERROR",
      message: "An unexpected error occurred."
    }
  };
}

/** Returns the public HTTP status code for a domain error code. */
function getDomainStatusCode(code: string): number {
  if (code === "FORBIDDEN") {
    return 403;
  }

  if (code === "LIST_NOT_FOUND" || code === "TODO_NOT_FOUND" || code === "USER_NOT_FOUND") {
    return 404;
  }

  if (
    code === "MEMBER_ALREADY_EXISTS" ||
    code === "OWNER_CANNOT_BE_REMOVED" ||
    code === "TODO_ALREADY_COMPLETE" ||
    code === "TODO_EXISTS" ||
    code === "USER_EXISTS" ||
    code === "USERNAME_EXISTS"
  ) {
    return 409;
  }

  return 400;
}
