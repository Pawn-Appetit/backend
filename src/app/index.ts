import { serveStatic } from "@hono/node-server/serve-static";
import { Scalar } from "@scalar/hono-api-reference";
import { Hono } from "hono";
import { except } from "hono/combine";
import { compress } from "hono/compress";
import { cors } from "hono/cors";
import { etag } from "hono/etag";
import { logger } from "hono/logger";
import { requestId } from "hono/request-id";
import { timing } from "hono/timing";
import { openAPIRouteHandler } from "hono-openapi";
import type { Domain } from "../domain/types";
import { env } from "../env";
import { BACKEND_VERSION } from "../version";
import { handleError } from "./error";
import { createHealthRoutes } from "./routes/health";
import { createTauriReleasesRoutes } from "./routes/tauri-releases";

const openAPIMetadata = {
  documentation: {
    info: {
      title: "Pawn-Appetit Backend API",
      version: BACKEND_VERSION,
      description: "Backend API for Pawn-Appetit projects",
    },
    servers: [
      {
        url: "http://localhost:4321",
        description: "Development server",
      },
    ],
  },
};

export function createApp(domain: Domain): Hono {
  const app = new Hono();

  // Static files
  app.use("/favicon.ico", serveStatic({ path: "./src/favicon.ico" }));

  // OpenAPI specification endpoint
  app.get("/openapi.json", openAPIRouteHandler(app, openAPIMetadata));

  // Scalar API documentation
  app.get(
    "/docs",
    Scalar({
      theme: "default",
      layout: "modern",
      url: "/openapi.json",
    }),
  );

  // Middleware
  app.use("*", requestId());
  app.use("*", timing());
  app.use("*", logger());
  app.use("*", compress());
  app.use("*", except(["/api/health/*", "/api/tauri-releases/*"], etag()));
  app.use(
    "*",
    cors({
      origin: env.CORS_ORIGIN,
      allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
      allowHeaders: ["Content-Type", "Authorization", "x-include-prereleases"],
    }),
  );

  // Routes
  app.route("/api/health", createHealthRoutes());
  app.route("/api/tauri-releases", createTauriReleasesRoutes(domain));

  app.get("/", (c) => {
    return c.json({
      name: "Pawn-Appetit Backend",
      version: BACKEND_VERSION,
      description: "Backend for Pawn-Appetit projects",
      endpoints: {
        health: "/api/health",
        openapi: "/openapi.json",
        docs: "/docs",
      },
      organization: "Pawn-Appetit",
      github: "https://github.com/Pawn-Appetit",
    });
  });

  // 404 handler
  app.notFound((c) => {
    return c.json({ error: "Not Found" }, 404);
  });

  // Error handler
  app.onError((err, c) => handleError(err, c));

  return app;
}
