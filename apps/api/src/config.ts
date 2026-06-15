export interface ApiConfig {
  readonly host: string;
  readonly port: number;
  readonly sessionSecret: string;
  readonly sessionCookieName: string;
  readonly sessionCookieSecure: boolean;
  readonly allowedOrigins: readonly string[];
  readonly authRateLimitMax: number;
  readonly authRateLimitWindowMs: number;
}

const defaultSessionSecret = "local-session-secret-change-me-32-bytes";

/** Reads API configuration from environment variables with local workshop defaults. */
export function readApiConfig(env: NodeJS.ProcessEnv = process.env): ApiConfig {
  const isProduction = env["NODE_ENV"] === "production";
  const sessionSecret = env["SESSION_SECRET"] ?? defaultSessionSecret;

  if (isProduction && sessionSecret === defaultSessionSecret) {
    throw new Error("SESSION_SECRET must be set to a non-default value in production.");
  }

  return {
    host: env["HOST"] ?? "127.0.0.1",
    port: Number.parseInt(env["PORT"] ?? "3000", 10),
    sessionSecret,
    sessionCookieName: env["SESSION_COOKIE_NAME"] ?? "afe.sid",
    sessionCookieSecure: readBoolean(env["SESSION_COOKIE_SECURE"], isProduction),
    allowedOrigins: readStringList(env["ALLOWED_ORIGINS"]),
    authRateLimitMax: Number.parseInt(env["AUTH_RATE_LIMIT_MAX"] ?? "5", 10),
    authRateLimitWindowMs: Number.parseInt(env["AUTH_RATE_LIMIT_WINDOW_MS"] ?? "60000", 10)
  };
}

/** Reads a boolean env var, falling back to the provided default when unset. */
function readBoolean(value: string | undefined, defaultValue: boolean): boolean {
  if (value === undefined) {
    return defaultValue;
  }

  return value === "true";
}

/** Reads a comma-separated env var into trimmed non-empty values. */
function readStringList(value: string | undefined): readonly string[] {
  if (value === undefined) {
    return [];
  }

  return value
    .split(",")
    .map(
      /** Trims one list entry from the env var. */
      (item) => item.trim()
    )
    .filter(
      /** Keeps only configured entries. */
      (item) => item.length > 0
    );
}
