import "reflect-metadata";
import { env } from "./config/env";
import { createApp } from "./app";
import { healthService } from "./services/health.service";
import { startServer } from "./server";

async function main(): Promise<void> {
  // Do not block startup on the database: /api/health reports "degraded" until it is reachable.
  void healthService.isDbUp().then((up) => {
    if (!up) console.error("Database is not reachable yet; will retry on /api/health checks.");
  });

  try {
    await startServer(createApp(), env.API_PORT);
  } catch (err) {
    console.error(`Failed to listen on port ${env.API_PORT}: ${(err as Error).message}`);
    process.exit(1);
  }
  console.log(`API listening on http://localhost:${env.API_PORT}`);
}

void main();
