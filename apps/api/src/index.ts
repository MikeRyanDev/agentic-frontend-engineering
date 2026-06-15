import { readApiConfig } from "./config.js";
import { createApiServer } from "./server.js";

/** Starts the API server process for local development or deployment. */
async function main(): Promise<void> {
  const config = readApiConfig();
  const app = await createApiServer({
    config,
    logger: true
  });

  await app.listen({
    host: config.host,
    port: config.port
  });
}

main().catch(
  /** Reports fatal startup failures and exits non-zero. */
  (error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  }
);
