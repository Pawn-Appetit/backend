import { vi } from "vitest";
import type { CheckForUpdatesReturn, Domain, ITauriReleasesService } from "../domain/types";
import type { GitHubRelease, IGithubApi, Infrastructure } from "../infrastructure/types";

export function createMockInfrastructure(overrides: Partial<Infrastructure> = {}): Infrastructure {
  const defaultMockInfrastructure: Infrastructure = {
    shutdown: vi.fn(),
    githubApi: {
      getLatestRelease: vi.fn().mockResolvedValue({
        tag_name: "v1.0.1",
        name: "Test Release",
        body: "Test release notes",
        published_at: "2024-01-01T00:00:00Z",
        assets: [
          {
            url: "https://api.github.com/repos/Pawn-Appetit/pawn-appetit/releases/assets/1",
            browser_download_url: "https://example.com/app-1.0.1.exe",
            id: 1,
            node_id: "RA_kwDOABC123",
            name: "app-windows-x86_64.exe",
            label: null,
            state: "uploaded" as const,
            content_type: "application/octet-stream",
            size: 1000000,
            download_count: 0,
            created_at: "2024-01-01T00:00:00Z",
            updated_at: "2024-01-01T00:00:00Z",
            uploader: null,
          },
          {
            url: "https://api.github.com/repos/Pawn-Appetit/pawn-appetit/releases/assets/2",
            browser_download_url: "https://example.com/app-1.0.1.exe.sig",
            id: 2,
            node_id: "RA_kwDOABC456",
            name: "app-windows-x86_64.exe.sig",
            label: null,
            state: "uploaded" as const,
            content_type: "text/plain",
            size: 1000,
            download_count: 0,
            created_at: "2024-01-01T00:00:00Z",
            updated_at: "2024-01-01T00:00:00Z",
            uploader: null,
          },
        ],
        prerelease: false,
        draft: false,
      } as GitHubRelease),
    } as unknown as IGithubApi,
  };

  return {
    ...defaultMockInfrastructure,
    ...overrides,
  };
}

export function createMockTauriReleasesService(overrides: Partial<ITauriReleasesService> = {}): ITauriReleasesService {
  const defaultMockService: ITauriReleasesService = {
    checkForUpdates: vi.fn().mockResolvedValue({
      version: "1.0.1",
      notes: "Test update",
      pub_date: "2024-01-01T00:00:00Z",
      url: "https://example.com/update.exe",
      signature: "test-signature",
    } as CheckForUpdatesReturn),
  };

  return {
    ...defaultMockService,
    ...overrides,
  };
}

export function createMockDomain(overrides: Partial<Domain> = {}): Domain {
  const defaultMockDomain: Domain = {
    tauriReleasesService: createMockTauriReleasesService(),
  };

  return {
    ...defaultMockDomain,
    ...overrides,
  };
}

export function createMockGitHubRelease(overrides: Partial<GitHubRelease> = {}): GitHubRelease {
  return {
    url: "https://api.github.com/repos/Pawn-Appetit/pawn-appetit/releases/1",
    html_url: "https://github.com/Pawn-Appetit/pawn-appetit/releases/tag/v1.0.1",
    assets_url: "https://api.github.com/repos/Pawn-Appetit/pawn-appetit/releases/1/assets",
    upload_url: "https://uploads.github.com/repos/Pawn-Appetit/pawn-appetit/releases/1/assets{?name,label}",
    tarball_url: "https://api.github.com/repos/Pawn-Appetit/pawn-appetit/tarball/v1.0.1",
    zipball_url: "https://api.github.com/repos/Pawn-Appetit/pawn-appetit/zipball/v1.0.1",
    id: 1,
    node_id: "RE_kwDOABC123",
    tag_name: "v1.0.1",
    target_commitish: "main",
    name: "Test Release",
    body: "Test release notes",
    draft: false,
    prerelease: false,
    created_at: "2024-01-01T00:00:00Z",
    published_at: "2024-01-01T00:00:00Z",
    author: {
      login: "test-user",
      id: 1,
      node_id: "MDQ6VXNlcjE=",
      avatar_url: "https://github.com/images/error/test-user_happy.gif",
      gravatar_id: "",
      url: "https://api.github.com/users/test-user",
      html_url: "https://github.com/test-user",
      followers_url: "https://api.github.com/users/test-user/followers",
      following_url: "https://api.github.com/users/test-user/following{/other_user}",
      gists_url: "https://api.github.com/users/test-user/gists{/gist_id}",
      starred_url: "https://api.github.com/users/test-user/starred{/owner}{/repo}",
      subscriptions_url: "https://api.github.com/users/test-user/subscriptions",
      organizations_url: "https://api.github.com/users/test-user/orgs",
      repos_url: "https://api.github.com/users/test-user/repos",
      events_url: "https://api.github.com/users/test-user/events{/privacy}",
      received_events_url: "https://api.github.com/users/test-user/received_events",
      type: "User",
      site_admin: false,
    },
    assets: [
      {
        url: "https://api.github.com/repos/Pawn-Appetit/pawn-appetit/releases/assets/1",
        browser_download_url: "https://example.com/app-1.0.1.exe",
        id: 1,
        node_id: "RA_kwDOABC123",
        name: "app-windows-x86_64.exe",
        label: null,
        state: "uploaded" as const,
        content_type: "application/octet-stream",
        size: 1000000,
        download_count: 0,
        created_at: "2024-01-01T00:00:00Z",
        updated_at: "2024-01-01T00:00:00Z",
        uploader: null,
      },
      {
        url: "https://api.github.com/repos/Pawn-Appetit/pawn-appetit/releases/assets/2",
        browser_download_url: "https://example.com/app-1.0.1.exe.sig",
        id: 2,
        node_id: "RA_kwDOABC456",
        name: "app-windows-x86_64.exe.sig",
        label: null,
        state: "uploaded" as const,
        content_type: "text/plain",
        size: 1000,
        download_count: 0,
        created_at: "2024-01-01T00:00:00Z",
        updated_at: "2024-01-01T00:00:00Z",
        uploader: null,
      },
    ],
    ...overrides,
  } as GitHubRelease;
}
