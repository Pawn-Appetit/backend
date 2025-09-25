import { beforeEach, describe, expect, it, vi } from "vitest";
import { InfrastructureError } from "./errors";
import { GithubApi } from "./github-api";

// Mock the env module
vi.mock("../env", () => ({
  env: {
    GITHUB_TOKEN: "test-token",
  },
}));

// Mock Octokit
const mockOctokitRequest = vi.fn();
vi.mock("@octokit/core", () => ({
  Octokit: vi.fn().mockImplementation(() => ({
    request: mockOctokitRequest,
  })),
}));

describe("GithubApi", () => {
  let githubApi: GithubApi;

  beforeEach(() => {
    githubApi = new GithubApi();
    vi.clearAllMocks();
  });

  describe("getLatestRelease", () => {
    it("should fetch latest stable release when includePrereleases is false", async () => {
      const mockRelease = {
        tag_name: "v1.0.0",
        name: "Release 1.0.0",
        body: "Stable release",
        published_at: "2024-01-01T00:00:00Z",
        assets: [],
        prerelease: false,
        draft: false,
      };

      mockOctokitRequest.mockResolvedValue({
        data: mockRelease,
      });

      const result = await githubApi.getLatestRelease("pawn-appetit", false);

      expect(mockOctokitRequest).toHaveBeenCalledWith("GET /repos/{owner}/{repo}/releases/latest", {
        owner: "Pawn-Appetit",
        repo: "pawn-appetit",
      });
      expect(result).toEqual(mockRelease);
    });

    it("should fetch latest release including prereleases when includePrereleases is true", async () => {
      const mockReleases = [
        {
          tag_name: "v1.0.0",
          name: "Release 1.0.0",
          body: "Stable release",
          published_at: "2024-01-01T00:00:00Z",
          assets: [],
          prerelease: false,
          draft: false,
        },
        {
          tag_name: "v1.1.0-beta.1",
          name: "Release 1.1.0 Beta",
          body: "Beta release",
          published_at: "2024-01-02T00:00:00Z",
          assets: [],
          prerelease: true,
          draft: false,
        },
      ];

      mockOctokitRequest.mockResolvedValue({
        data: mockReleases,
      });

      const result = await githubApi.getLatestRelease("pawn-appetit", true);

      expect(mockOctokitRequest).toHaveBeenCalledWith("GET /repos/{owner}/{repo}/releases", {
        owner: "Pawn-Appetit",
        repo: "pawn-appetit",
        per_page: 100,
      });
      expect(result).toEqual(mockReleases[1]); // Should return the latest prerelease
    });

    it("should return latest stable release when no newer prereleases exist", async () => {
      const mockReleases = [
        {
          tag_name: "v1.0.0",
          name: "Release 1.0.0",
          body: "Stable release",
          published_at: "2024-01-02T00:00:00Z",
          assets: [],
          prerelease: false,
          draft: false,
        },
        {
          tag_name: "v0.9.0-beta.1",
          name: "Release 0.9.0 Beta",
          body: "Beta release",
          published_at: "2024-01-01T00:00:00Z",
          assets: [],
          prerelease: true,
          draft: false,
        },
      ];

      mockOctokitRequest.mockResolvedValue({
        data: mockReleases,
      });

      const result = await githubApi.getLatestRelease("pawn-appetit", true);

      expect(result).toEqual(mockReleases[0]); // Should return the latest stable
    });

    it("should return latest prerelease when no stable releases exist", async () => {
      const mockReleases = [
        {
          tag_name: "v1.0.0-beta.1",
          name: "Release 1.0.0 Beta",
          body: "Beta release",
          published_at: "2024-01-02T00:00:00Z",
          assets: [],
          prerelease: true,
          draft: false,
        },
        {
          tag_name: "v0.9.0-beta.1",
          name: "Release 0.9.0 Beta",
          body: "Beta release",
          published_at: "2024-01-01T00:00:00Z",
          assets: [],
          prerelease: true,
          draft: false,
        },
      ];

      mockOctokitRequest.mockResolvedValue({
        data: mockReleases,
      });

      const result = await githubApi.getLatestRelease("pawn-appetit", true);

      expect(result).toEqual(mockReleases[0]); // Should return the latest prerelease
    });

    it("should filter out draft releases", async () => {
      const mockReleases = [
        {
          tag_name: "v1.0.0",
          name: "Release 1.0.0",
          body: "Stable release",
          published_at: "2024-01-02T00:00:00Z",
          assets: [],
          prerelease: false,
          draft: true, // This should be filtered out
        },
        {
          tag_name: "v0.9.0",
          name: "Release 0.9.0",
          body: "Stable release",
          published_at: "2024-01-01T00:00:00Z",
          assets: [],
          prerelease: false,
          draft: false,
        },
      ];

      mockOctokitRequest.mockResolvedValue({
        data: mockReleases,
      });

      const result = await githubApi.getLatestRelease("pawn-appetit", true);

      expect(result).toEqual(mockReleases[1]); // Should return the non-draft release
    });

    it("should throw InfrastructureError when no non-draft releases found", async () => {
      const mockReleases = [
        {
          tag_name: "v1.0.0",
          name: "Release 1.0.0",
          body: "Draft release",
          published_at: "2024-01-01T00:00:00Z",
          assets: [],
          prerelease: false,
          draft: true,
        },
      ];

      mockOctokitRequest.mockResolvedValue({
        data: mockReleases,
      });

      await expect(githubApi.getLatestRelease("pawn-appetit", true)).rejects.toThrow(
        new InfrastructureError("NO_RELEASES_FOUND", "No non-draft releases found"),
      );
    });

    it("should throw InfrastructureError for other GitHub API errors", async () => {
      const error = new Error("API Error") as Error & { status: number };
      error.status = 500;

      mockOctokitRequest.mockRejectedValue(error);

      await expect(githubApi.getLatestRelease("pawn-appetit", false)).rejects.toThrow(
        new InfrastructureError("GITHUB_API_ERROR", "Failed to fetch release from GitHub"),
      );
    });

    it("should handle releases with missing published_at dates", async () => {
      const mockReleases = [
        {
          tag_name: "v1.0.0",
          name: "Release 1.0.0",
          body: "Release without date",
          published_at: null,
          assets: [],
          prerelease: false,
          draft: false,
        },
        {
          tag_name: "v0.9.0",
          name: "Release 0.9.0",
          body: "Release with date",
          published_at: "2024-01-01T00:00:00Z",
          assets: [],
          prerelease: false,
          draft: false,
        },
      ];

      mockOctokitRequest.mockResolvedValue({
        data: mockReleases,
      });

      const result = await githubApi.getLatestRelease("pawn-appetit", true);

      // The logic should return the release with the latest date, which is v1.0.0 (even though it's null, it's processed as the latest)
      expect(result).toEqual(mockReleases[0]); // Should return the release without a date (latest by tag)
    });
  });
});
