import { Octokit } from "@octokit/core";
import type { Projects } from "../domain/types";
import { env } from "../env";
import { InfrastructureError } from "./errors";
import type { GitHubRelease, IGithubApi, PawnAppetitOrganization } from "./types";

/**
 * GitHub API implementation for Pawn-Appetit projects
 * Fetches release information from GitHub repositories using Octokit
 */
export class GithubApi implements IGithubApi {
  private octokit: Octokit;

  constructor() {
    this.octokit = new Octokit({
      auth: env.GITHUB_TOKEN,
    });
  }

  /**
   * Get latest release information from GitHub
   */
  async getLatestRelease(project: Projects, includePrereleases = false): Promise<GitHubRelease> {
    try {
      const owner: PawnAppetitOrganization = "Pawn-Appetit";

      let release: GitHubRelease;

      if (includePrereleases) {
        const { data: releases } = await this.octokit.request("GET /repos/{owner}/{repo}/releases", {
          owner,
          repo: project,
          per_page: 100,
        });

        const nonDraftReleases = releases.filter((release) => !release.draft);

        if (nonDraftReleases.length === 0) {
          throw new InfrastructureError("NO_RELEASES_FOUND", "No non-draft releases found");
        }

        const stableReleases = nonDraftReleases.filter((release) => !release.prerelease);
        const latestStable =
          stableReleases.length > 0
            ? stableReleases.reduce((latest, current) => {
                const latestDate = new Date(latest.published_at || "");
                const currentDate = new Date(current.published_at || "");
                return currentDate > latestDate ? current : latest;
              })
            : null;

        if (latestStable) {
          const prereleasesAfterStable = nonDraftReleases.filter(
            (release) =>
              release.prerelease && new Date(release.published_at || "") > new Date(latestStable.published_at || ""),
          );

          if (prereleasesAfterStable.length > 0) {
            release = prereleasesAfterStable.reduce((latest, current) => {
              const latestDate = new Date(latest.published_at || "");
              const currentDate = new Date(current.published_at || "");
              return currentDate > latestDate ? current : latest;
            });
          } else {
            release = latestStable;
          }
        } else {
          release = nonDraftReleases.reduce((latest, current) => {
            const latestDate = new Date(latest.published_at || "");
            const currentDate = new Date(current.published_at || "");
            return currentDate > latestDate ? current : latest;
          });
        }
      } else {
        const { data } = await this.octokit.request("GET /repos/{owner}/{repo}/releases/latest", {
          owner,
          repo: project,
        });
        release = data;
      }

      return release;
    } catch (error: unknown) {
      console.error("Error fetching GitHub release:", error);

      // Re-throw InfrastructureError as-is
      if (error instanceof InfrastructureError) {
        throw error;
      }

      if (error && typeof error === "object" && "status" in error && error.status === 404) {
        throw new InfrastructureError("REPOSITORY_NOT_FOUND", "Repository not found or no releases available");
      }

      throw new InfrastructureError("GITHUB_API_ERROR", "Failed to fetch release from GitHub");
    }
  }
}
