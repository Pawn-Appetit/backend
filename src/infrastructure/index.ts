import { GithubApi } from "./github-api";
import type { Infrastructure } from "./types";

export function createInfrastructure(): Infrastructure {
  const githubApi = new GithubApi();
  return {
    githubApi,
    shutdown: () => Promise.resolve(),
  };
}
