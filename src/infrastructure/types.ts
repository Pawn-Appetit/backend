import type { Endpoints } from "@octokit/types";
import type { Projects } from "../domain/types";

export type PawnAppetitOrganization = "Pawn-Appetit";

export type GitHubRelease = Endpoints["GET /repos/{owner}/{repo}/releases/latest"]["response"]["data"];
export type GitHubAsset = Endpoints["GET /repos/{owner}/{repo}/releases/latest"]["response"]["data"]["assets"][0];

export interface IGithubApi {
  getLatestRelease: (project: Projects, includePrereleases: boolean) => Promise<GitHubRelease>;
}

export interface Infrastructure {
  githubApi: IGithubApi;
  shutdown: () => Promise<void>;
}
