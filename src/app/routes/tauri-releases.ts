import { Hono } from "hono";
import { describeRoute, resolver, validator } from "hono-openapi";
import type { Domain } from "../../domain/types";
import { TauriReleasesParamsSchema, TauriReleasesResponseSchema } from "../../domain/types";
import { ErrorResponseSchema, TauriReleasesHeadersSchema } from "../types";

export function createTauriReleasesRoutes(domain: Domain): Hono {
  const router = new Hono();

  router.get(
    "/:project/:target/:arch/:current_version",
    describeRoute({
      tags: ["Tauri Updater"],
      summary: "Check for updates",
      description:
        "Tauri updater v2 API endpoint to check for application updates.\n\nBased on: https://v2.tauri.app/plugin/updater/",
      responses: {
        200: {
          description: "Update available",
          content: {
            "application/json": {
              schema: resolver(TauriReleasesResponseSchema),
            },
          },
        },
        204: {
          description: "No update available",
        },
        400: {
          description: "Invalid request parameters",
          content: {
            "application/json": {
              schema: resolver(ErrorResponseSchema),
            },
          },
        },
        404: {
          description: "Project not found",
          content: {
            "application/json": {
              schema: resolver(ErrorResponseSchema),
            },
          },
        },
        500: {
          description: "Internal server error",
          content: {
            "application/json": {
              schema: resolver(ErrorResponseSchema),
            },
          },
        },
      },
    }),
    validator("param", TauriReleasesParamsSchema),
    validator("header", TauriReleasesHeadersSchema),
    async (c) => {
      const { project, target, arch, current_version } = c.req.valid("param");
      const { "x-include-prereleases": prereleases } = c.req.valid("header");

      const result = await domain.tauriReleasesService.checkForUpdates({
        project,
        target,
        arch,
        current_version,
        include_prereleases: prereleases,
      });
      if (!result) {
        return c.body(null, 204);
      }
      return c.json(result, 200);
    },
  );

  return router;
}
