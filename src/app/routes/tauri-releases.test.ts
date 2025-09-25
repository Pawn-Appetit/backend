import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Domain } from "../../domain/types";
import { createMockDomain } from "../../test/mocks";
import { createTestApp } from "../../test/utils";

// Mock the version utility
vi.mock("../../version", () => ({
  BACKEND_VERSION: "1.0.0-test",
}));

describe("Tauri Releases Routes", () => {
  let app: ReturnType<typeof createTestApp>;
  let mockDomain: Domain;

  beforeEach(() => {
    mockDomain = createMockDomain();
    app = createTestApp(mockDomain);
    vi.clearAllMocks();
  });

  describe("GET /api/tauri-releases/:project/:target/:arch/:current_version", () => {
    it("should return update information when update is available", async () => {
      const mockUpdate = {
        version: "1.1.0",
        notes: "New features and bug fixes",
        pub_date: "2024-01-02T00:00:00Z",
        url: "https://example.com/update.exe",
        signature: "test-signature",
      };

      vi.mocked(mockDomain.tauriReleasesService.checkForUpdates).mockResolvedValue(mockUpdate);

      const res = await app.request("/api/tauri-releases/pawn-appetit/windows/x86_64/1.0.0");

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data).toEqual(mockUpdate);
      expect(mockDomain.tauriReleasesService.checkForUpdates).toHaveBeenCalledWith({
        project: "pawn-appetit",
        target: "windows",
        arch: "x86_64",
        current_version: "1.0.0",
        include_prereleases: false,
      });
    });

    it("should return 204 when no update is available", async () => {
      vi.mocked(mockDomain.tauriReleasesService.checkForUpdates).mockResolvedValue(undefined);

      const res = await app.request("/api/tauri-releases/pawn-appetit/windows/x86_64/1.1.0");

      expect(res.status).toBe(204);
      expect(mockDomain.tauriReleasesService.checkForUpdates).toHaveBeenCalledWith({
        project: "pawn-appetit",
        target: "windows",
        arch: "x86_64",
        current_version: "1.1.0",
        include_prereleases: false,
      });
    });

    it("should include prereleases when include_prereleases query parameter is true", async () => {
      const mockUpdate = {
        version: "1.1.0-beta.1",
        notes: "Beta release",
        pub_date: "2024-01-02T00:00:00Z",
        url: "https://example.com/beta.exe",
        signature: "test-signature",
      };

      vi.mocked(mockDomain.tauriReleasesService.checkForUpdates).mockResolvedValue(mockUpdate);

      const res = await app.request("/api/tauri-releases/pawn-appetit/windows/x86_64/1.0.0", {
        headers: {
          "x-include-prereleases": "true",
        },
      });

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data).toEqual(mockUpdate);
      expect(mockDomain.tauriReleasesService.checkForUpdates).toHaveBeenCalledWith({
        project: "pawn-appetit",
        target: "windows",
        arch: "x86_64",
        current_version: "1.0.0",
        include_prereleases: true,
      });
    });

    it("should handle different platforms and architectures", async () => {
      const mockUpdate = {
        version: "1.1.0",
        notes: "macOS update",
        pub_date: "2024-01-02T00:00:00Z",
        url: "https://example.com/macos.dmg",
        signature: "test-signature",
      };

      vi.mocked(mockDomain.tauriReleasesService.checkForUpdates).mockResolvedValue(mockUpdate);

      const res = await app.request("/api/tauri-releases/pawn-appetit/darwin/aarch64/1.0.0");

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data).toEqual(mockUpdate);
      expect(mockDomain.tauriReleasesService.checkForUpdates).toHaveBeenCalledWith({
        project: "pawn-appetit",
        target: "darwin",
        arch: "aarch64",
        current_version: "1.0.0",
        include_prereleases: false,
      });
    });

    it("should return 400 for invalid project", async () => {
      const res = await app.request("/api/tauri-releases/invalid-project/windows/x86_64/1.0.0");

      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error[0].message).toContain("Invalid enum value");
    });

    it("should return 400 for invalid target", async () => {
      const res = await app.request("/api/tauri-releases/pawn-appetit/invalid-target/x86_64/1.0.0");

      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error[0].message).toContain("Invalid enum value");
    });

    it("should return 400 for invalid architecture", async () => {
      const res = await app.request("/api/tauri-releases/pawn-appetit/windows/invalid-arch/1.0.0");

      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error[0].message).toContain("Invalid enum value");
    });

    it("should return 400 for invalid version format", async () => {
      const res = await app.request("/api/tauri-releases/pawn-appetit/windows/x86_64/invalid-version");

      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.success).toBe(false);
      expect(data.error[0].message).toContain("Invalid");
    });

    it("should return 500 when service throws an error", async () => {
      vi.mocked(mockDomain.tauriReleasesService.checkForUpdates).mockRejectedValue(new Error("Service error"));

      const res = await app.request("/api/tauri-releases/pawn-appetit/windows/x86_64/1.0.0");

      expect(res.status).toBe(500);
      const data = await res.json();
      expect(data.success).toBe(false);
      expect(data.error.code).toBe("INTERNAL_ERROR");
      expect(data.error.message).toBe("Service error");
    });
  });

  describe("CORS and Headers", () => {
    it("should include CORS headers in responses", async () => {
      vi.mocked(mockDomain.tauriReleasesService.checkForUpdates).mockResolvedValue(undefined);

      const res = await app.request("/api/tauri-releases/pawn-appetit/windows/x86_64/1.0.0");

      expect(res.headers.get("access-control-allow-origin")).toBe("*");
    });

    it("should include request ID header", async () => {
      vi.mocked(mockDomain.tauriReleasesService.checkForUpdates).mockResolvedValue(undefined);

      const res = await app.request("/api/tauri-releases/pawn-appetit/windows/x86_64/1.0.0");

      expect(res.headers.get("x-request-id")).toBeDefined();
    });

    it("should include timing header", async () => {
      vi.mocked(mockDomain.tauriReleasesService.checkForUpdates).mockResolvedValue(undefined);

      const res = await app.request("/api/tauri-releases/pawn-appetit/windows/x86_64/1.0.0");

      expect(res.headers.get("server-timing")).toBeDefined();
    });
  });
});
