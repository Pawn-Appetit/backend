import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Infrastructure } from "../infrastructure/types";
import { createMockGitHubRelease, createMockInfrastructure } from "../test/mocks";
import { TauriReleasesService } from "./tauri-releases-service";

// Mock fetch globally
global.fetch = vi.fn();

describe("TauriReleasesService", () => {
  let service: TauriReleasesService;
  let mockInfrastructure: Infrastructure;

  beforeEach(() => {
    mockInfrastructure = createMockInfrastructure();
    service = new TauriReleasesService(mockInfrastructure);
    vi.clearAllMocks();
  });

  describe("checkForUpdates", () => {
    it("should return undefined when current version is latest", async () => {
      const mockRelease = createMockGitHubRelease({
        tag_name: "v1.0.0",
      });

      vi.mocked(mockInfrastructure.githubApi.getLatestRelease).mockResolvedValue(mockRelease);

      const result = await service.checkForUpdates({
        project: "pawn-appetit",
        target: "windows",
        arch: "x86_64",
        current_version: "1.0.0",
      });

      expect(result).toBeUndefined();
    });

    it("should return update info when newer version is available", async () => {
      const mockRelease = createMockGitHubRelease({
        tag_name: "v1.1.0",
        assets: [
          {
            ...createMockGitHubRelease().assets[0],
            name: "app-windows-x86_64.exe",
            browser_download_url: "https://example.com/app-1.1.0.exe",
          },
          {
            ...createMockGitHubRelease().assets[1],
            name: "app-windows-x86_64.exe.sig",
            browser_download_url: "https://example.com/app-1.1.0.exe.sig",
          },
        ],
      });

      vi.mocked(mockInfrastructure.githubApi.getLatestRelease).mockResolvedValue(mockRelease);
      vi.mocked(fetch).mockResolvedValue({
        text: () => Promise.resolve("test-signature-content"),
      } as Response);

      const result = await service.checkForUpdates({
        project: "pawn-appetit",
        target: "windows",
        arch: "x86_64",
        current_version: "1.0.0",
      });

      expect(result).toEqual({
        version: "1.1.0",
        notes: "Test release notes",
        pub_date: "2024-01-01T00:00:00Z",
        url: "https://example.com/app-1.1.0.exe",
        signature: "test-signature-content",
      });
    });

    it("should handle prereleases when include_prereleases is true", async () => {
      const mockRelease = createMockGitHubRelease({
        tag_name: "v1.1.0-beta.1",
        prerelease: true,
      });

      vi.mocked(mockInfrastructure.githubApi.getLatestRelease).mockResolvedValue(mockRelease);

      await service.checkForUpdates({
        project: "pawn-appetit",
        target: "windows",
        arch: "x86_64",
        current_version: "1.0.0",
        include_prereleases: true,
      });

      expect(mockInfrastructure.githubApi.getLatestRelease).toHaveBeenCalledWith("pawn-appetit", true);
    });

    it("should exclude prereleases by default", async () => {
      const mockRelease = createMockGitHubRelease({
        tag_name: "v1.1.0",
        prerelease: false,
      });

      vi.mocked(mockInfrastructure.githubApi.getLatestRelease).mockResolvedValue(mockRelease);

      await service.checkForUpdates({
        project: "pawn-appetit",
        target: "windows",
        arch: "x86_64",
        current_version: "1.0.0",
      });

      expect(mockInfrastructure.githubApi.getLatestRelease).toHaveBeenCalledWith("pawn-appetit", false);
    });
  });

  describe("Platform and Architecture Detection", () => {
    it("should detect Windows x86_64 platform correctly", async () => {
      const mockRelease = createMockGitHubRelease({
        assets: [
          {
            ...createMockGitHubRelease().assets[0],
            name: "app-windows-x86_64.exe",
            browser_download_url: "https://example.com/windows-x64.exe",
          },
          {
            ...createMockGitHubRelease().assets[1],
            name: "app-windows-x86_64.exe.sig",
            browser_download_url: "https://example.com/windows-x64.exe.sig",
          },
        ],
      });

      vi.mocked(mockInfrastructure.githubApi.getLatestRelease).mockResolvedValue(mockRelease);
      vi.mocked(fetch).mockResolvedValue({
        text: () => Promise.resolve("test-signature"),
      } as Response);

      const result = await service.checkForUpdates({
        project: "pawn-appetit",
        target: "windows",
        arch: "x86_64",
        current_version: "1.0.0",
      });

      expect(result?.url).toBe("https://example.com/windows-x64.exe");
    });

    it("should detect macOS aarch64 platform correctly", async () => {
      const mockRelease = createMockGitHubRelease({
        assets: [
          {
            ...createMockGitHubRelease().assets[0],
            name: "app-darwin-aarch64.dmg",
            browser_download_url: "https://example.com/macos-arm64.dmg",
          },
          {
            ...createMockGitHubRelease().assets[1],
            name: "app-darwin-aarch64.dmg.sig",
            browser_download_url: "https://example.com/macos-arm64.dmg.sig",
          },
        ],
      });

      vi.mocked(mockInfrastructure.githubApi.getLatestRelease).mockResolvedValue(mockRelease);
      vi.mocked(fetch).mockResolvedValue({
        text: () => Promise.resolve("test-signature"),
      } as Response);

      const result = await service.checkForUpdates({
        project: "pawn-appetit",
        target: "darwin",
        arch: "aarch64",
        current_version: "1.0.0",
      });

      expect(result?.url).toBe("https://example.com/macos-arm64.dmg");
    });

    it("should detect Linux x86_64 platform correctly", async () => {
      const mockRelease = createMockGitHubRelease({
        assets: [
          {
            ...createMockGitHubRelease().assets[0],
            name: "app-linux-x86_64.AppImage",
            browser_download_url: "https://example.com/linux-x64.AppImage",
          },
          {
            ...createMockGitHubRelease().assets[1],
            name: "app-linux-x86_64.AppImage.sig",
            browser_download_url: "https://example.com/linux-x64.AppImage.sig",
          },
        ],
      });

      vi.mocked(mockInfrastructure.githubApi.getLatestRelease).mockResolvedValue(mockRelease);
      vi.mocked(fetch).mockResolvedValue({
        text: () => Promise.resolve("test-signature"),
      } as Response);

      const result = await service.checkForUpdates({
        project: "pawn-appetit",
        target: "linux",
        arch: "x86_64",
        current_version: "1.0.0",
      });

      expect(result?.url).toBe("https://example.com/linux-x64.AppImage");
    });

    it("should return undefined when no compatible assets exist", async () => {
      const mockRelease = createMockGitHubRelease({
        assets: [
          {
            ...createMockGitHubRelease().assets[0],
            name: "app-linux-x86_64.AppImage",
            browser_download_url: "https://example.com/linux-x64.AppImage",
          },
        ],
      });

      vi.mocked(mockInfrastructure.githubApi.getLatestRelease).mockResolvedValue(mockRelease);

      const result = await service.checkForUpdates({
        project: "pawn-appetit",
        target: "windows",
        arch: "x86_64",
        current_version: "1.0.0",
      });

      expect(result).toBeUndefined();
    });
  });

  describe("Signature Handling", () => {
    it("should fetch signature content when .sig file exists", async () => {
      const mockRelease = createMockGitHubRelease({
        assets: [
          {
            ...createMockGitHubRelease().assets[0],
            name: "app-windows-x86_64.exe",
            browser_download_url: "https://example.com/app.exe",
          },
          {
            ...createMockGitHubRelease().assets[1],
            name: "app-windows-x86_64.exe.sig",
            browser_download_url: "https://example.com/app.exe.sig",
          },
        ],
      });

      vi.mocked(mockInfrastructure.githubApi.getLatestRelease).mockResolvedValue(mockRelease);
      vi.mocked(fetch).mockResolvedValue({
        text: () => Promise.resolve("signature-content"),
      } as Response);

      const result = await service.checkForUpdates({
        project: "pawn-appetit",
        target: "windows",
        arch: "x86_64",
        current_version: "1.0.0",
      });

      expect(fetch).toHaveBeenCalledWith("https://example.com/app.exe.sig");
      expect(result?.signature).toBe("signature-content");
    });

    it("should fallback to signature URL when content fetch fails", async () => {
      const mockRelease = createMockGitHubRelease({
        assets: [
          {
            ...createMockGitHubRelease().assets[0],
            name: "app-windows-x86_64.exe",
            browser_download_url: "https://example.com/app.exe",
          },
          {
            ...createMockGitHubRelease().assets[1],
            name: "app-windows-x86_64.exe.sig",
            browser_download_url: "https://example.com/app.exe.sig",
          },
        ],
      });

      vi.mocked(mockInfrastructure.githubApi.getLatestRelease).mockResolvedValue(mockRelease);
      vi.mocked(fetch).mockRejectedValue(new Error("Network error"));

      const result = await service.checkForUpdates({
        project: "pawn-appetit",
        target: "windows",
        arch: "x86_64",
        current_version: "1.0.0",
      });

      expect(result?.signature).toBe("https://example.com/app.exe.sig");
    });

    it("should return undefined when no signature file exists", async () => {
      const mockRelease = createMockGitHubRelease({
        assets: [
          {
            ...createMockGitHubRelease().assets[0],
            name: "app-windows-x86_64.exe",
            browser_download_url: "https://example.com/app.exe",
          },
        ],
      });

      vi.mocked(mockInfrastructure.githubApi.getLatestRelease).mockResolvedValue(mockRelease);

      const result = await service.checkForUpdates({
        project: "pawn-appetit",
        target: "windows",
        arch: "x86_64",
        current_version: "1.0.0",
      });

      expect(result).toBeUndefined();
    });
  });

  describe("Version Comparison", () => {
    it("should handle version strings with v prefix", async () => {
      const mockRelease = createMockGitHubRelease({
        tag_name: "v1.1.0",
      });

      vi.mocked(mockInfrastructure.githubApi.getLatestRelease).mockResolvedValue(mockRelease);

      const result = await service.checkForUpdates({
        project: "pawn-appetit",
        target: "windows",
        arch: "x86_64",
        current_version: "1.0.0",
      });

      expect(result?.version).toBe("1.1.0");
    });

    it("should handle version strings without v prefix", async () => {
      const mockRelease = createMockGitHubRelease({
        tag_name: "1.1.0",
      });

      vi.mocked(mockInfrastructure.githubApi.getLatestRelease).mockResolvedValue(mockRelease);

      const result = await service.checkForUpdates({
        project: "pawn-appetit",
        target: "windows",
        arch: "x86_64",
        current_version: "1.0.0",
      });

      expect(result?.version).toBe("1.1.0");
    });

    it("should handle prerelease versions correctly", async () => {
      const mockRelease = createMockGitHubRelease({
        tag_name: "v1.1.0-beta.1",
        prerelease: true,
      });

      vi.mocked(mockInfrastructure.githubApi.getLatestRelease).mockResolvedValue(mockRelease);

      const result = await service.checkForUpdates({
        project: "pawn-appetit",
        target: "windows",
        arch: "x86_64",
        current_version: "1.0.0",
        include_prereleases: true,
      });

      expect(result?.version).toBe("1.1.0-beta.1");
    });
  });
});
