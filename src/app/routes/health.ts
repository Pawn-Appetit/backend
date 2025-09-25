import { Hono } from "hono";
import { describeRoute, resolver } from "hono-openapi";
import { BACKEND_VERSION } from "../../version";
import { HealthResponseSchema } from "../types";

/**
 * Health check routes
 */
export function createHealthRoutes(): Hono {
  const health = new Hono();

  health.get(
    "/",
    describeRoute({
      tags: ["Health"],
      summary: "Health check",
      description: "Check if the service is healthy",
      responses: {
        200: {
          description: "Service is healthy",
          content: {
            "application/json": {
              schema: resolver(HealthResponseSchema),
            },
          },
        },
      },
    }),
    (c) => {
      return c.json({
        status: "healthy",
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        version: BACKEND_VERSION,
      });
    },
  );

  return health;
}
