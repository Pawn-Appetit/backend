import { beforeEach, describe, expect, it, vi } from "vitest";
import { createTestApp } from "../test/utils";

// Mock the version utility
vi.mock("../version", () => ({
  BACKEND_VERSION: "1.0.0-test",
}));

describe("App Integration Tests", () => {
  let app: ReturnType<typeof createTestApp>;

  beforeEach(() => {
    app = createTestApp();
    vi.clearAllMocks();
  });

  describe("Root endpoint", () => {
    it("should return app information", async () => {
      const res = await app.request("/");

      expect(res.status).toBe(200);

      const data = await res.json();
      expect(data).toMatchObject({
        name: "Pawn-Appetit Backend",
        version: "1.0.0-test",
        description: "Backend for Pawn-Appetit projects",
        organization: "Pawn-Appetit",
        github: "https://github.com/Pawn-Appetit",
        endpoints: {
          health: "/api/health",
          openapi: "/openapi.json",
          docs: "/docs",
        },
      });
    });
  });

  describe("404 handler", () => {
    it("should return 404 for non-existent routes", async () => {
      const res = await app.request("/nonexistent");

      expect(res.status).toBe(404);

      const data = await res.json();
      expect(data).toMatchObject({
        error: "Not Found",
      });
    });
  });

  describe("CORS headers", () => {
    it("should include CORS headers in responses", async () => {
      const res = await app.request("/");

      expect(res.headers.get("access-control-allow-origin")).toBe("*");
    });
  });

  describe("Middleware integration", () => {
    it("should include request ID header", async () => {
      const res = await app.request("/");

      expect(res.headers.get("x-request-id")).toBeDefined();
    });

    it("should include timing header", async () => {
      const res = await app.request("/");

      expect(res.headers.get("server-timing")).toBeDefined();
    });

    it("should include ETag header", async () => {
      const res = await app.request("/");

      expect(res.headers.get("etag")).toBeDefined();
    });
  });

  describe("Error handling", () => {
    it("should handle application errors gracefully", async () => {
      // Create a domain with a service that throws errors
      const errorDomain = {
        tauriReleasesService: {
          checkForUpdates: vi.fn().mockRejectedValue(new Error("Test error")),
        },
      };

      const errorApp = createTestApp(errorDomain);

      // Test that the app doesn't crash on service errors
      const res = await errorApp.request("/api/tauri-releases/pawn-appetit/windows/x86_64/1.0.0");

      expect(res.status).toBe(500);
      const data = await res.json();
      expect(data.success).toBe(false);
      expect(data.error.code).toBe("INTERNAL_ERROR");
      expect(data.error.message).toBe("Test error");
    });
  });
});
