import "dotenv/config";
import { serve } from "@hono/node-server";
import { createApp } from "./app";
import { createDomain } from "./domain";
import { env } from "./env";
import { createInfrastructure } from "./infrastructure";
import { BACKEND_VERSION } from "./version";

const infrastructure = createInfrastructure();
const domain = createDomain(infrastructure);
const app = createApp(domain);

const port = env.PORT;

console.log(`🚀 Pawn-Appetit Backend v${BACKEND_VERSION} starting on port ${port}`);

const server = serve({
  fetch: app.fetch,
  port,
});

// graceful shutdown
process.on("SIGINT", () => {
  infrastructure.shutdown().then(() => {
    server.close();
    process.exit(0);
  });
});
process.on("SIGTERM", () => {
  infrastructure.shutdown().then(() => {
    server.close((err) => {
      if (err) {
        console.error(err);
        process.exit(1);
      }
      process.exit(0);
    });
  });
});
