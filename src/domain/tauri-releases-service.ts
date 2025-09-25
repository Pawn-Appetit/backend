import semver from "semver";
import type { GitHubAsset, GitHubRelease, Infrastructure } from "../infrastructure/types";
import type { Arches, CheckForUpdatesParams, CheckForUpdatesReturn, ITauriReleasesService, Targets } from "./types";

export const ARCH_FILTERS = {
  x86_64: ["x64", "amd64", "x86_64"],
  i686: ["x86", "i686"],
  aarch64: ["arm64", "aarch64"],
  armv7: ["armv7"],
} as const;

export type PlatformFilter = {
  extensions: string[];
  matches: string[];
};

export const PLATFORM_FILTERS: Record<Targets, PlatformFilter> = {
  darwin: {
    extensions: [".dmg", ".app", ".app.tar.gz"],
    matches: ["macos", "darwin", "osx"],
  },
  windows: {
    extensions: [".exe", ".msi"],
    matches: ["windows", "win"],
  },
  linux: {
    extensions: [".AppImage", ".deb", ".rpm", ".tar.gz"],
    matches: ["linux"],
  },
} as const;

export interface TransformedRelease {
  version: string;
  pub_date: string;
  notes: string | null | undefined;
  platforms: Record<string, PlatformInfo>;
}

export interface PlatformInfo {
  url: string;
  signature: string;
  required: boolean;
}

export class TauriReleasesService implements ITauriReleasesService {
  constructor(private infrastructure: Infrastructure) {}

  async checkForUpdates(params: CheckForUpdatesParams): Promise<CheckForUpdatesReturn | undefined> {
    const { project, target, arch, current_version: currentVersion, include_prereleases = false } = params;

    const latestRelease = await this.infrastructure.githubApi.getLatestRelease(project, include_prereleases);

    const release = await this.transformRelease(latestRelease);

    // Check if update is available using semver
    const currentClean = semver.clean(currentVersion) || currentVersion;
    const latestClean = semver.clean(release.version) || release.version;
    if (!semver.gt(latestClean, currentClean)) {
      return undefined;
    }

    // Find the platform-specific update info
    const platformKey = this.getPlatformKey(target, arch);
    const platformInfo = release.platforms[platformKey];

    if (!platformInfo) {
      return undefined;
    }

    return {
      version: release.version,
      notes: release.notes,
      pub_date: release.pub_date,
      url: platformInfo.url,
      signature: platformInfo.signature,
    };
  }

  private async transformRelease(githubRelease: GitHubRelease): Promise<TransformedRelease> {
    return {
      version: githubRelease.tag_name.replace("v", ""),
      pub_date: githubRelease.published_at || new Date().toISOString(),
      notes: githubRelease.body,
      platforms: await this.extractPlatforms(githubRelease.assets),
    };
  }

  private async extractPlatforms(assets: GitHubAsset[]): Promise<Record<string, PlatformInfo>> {
    const platforms: Record<string, PlatformInfo> = {};

    for (const asset of assets) {
      // Parse asset name to determine platform
      const platformInfo = this.parseAssetName(asset.name);
      if (platformInfo) {
        const signature = await this.findSignature(assets, asset);

        // Only include assets that have valid signatures
        if (signature) {
          const key = this.getPlatformKey(platformInfo.target, platformInfo.arch);

          platforms[key] = {
            url: asset.browser_download_url,
            signature,
            required: true,
          };
        }
      }
    }

    return platforms;
  }

  private parseAssetName(assetName: string): { target: string; arch: string } | null {
    const lowerAssetName = assetName.toLowerCase();

    // Find platform based on file extensions and matches
    let detectedPlatform: Targets | null = null;

    // Check extensions first (more specific) before matches
    for (const [platform, filter] of Object.entries(PLATFORM_FILTERS)) {
      const hasExtension = filter.extensions.some((ext) => {
        const normalizedExt = ext.toLowerCase();
        // Use exact extension matching to avoid false positives
        // Only match if the extension is at the end of the filename
        return lowerAssetName.endsWith(normalizedExt);
      });

      if (hasExtension) {
        detectedPlatform = platform as Targets;
        break;
      }
    }

    // If no platform found by extension, check matches
    if (!detectedPlatform) {
      for (const [platform, filter] of Object.entries(PLATFORM_FILTERS)) {
        const hasMatch = filter.matches.some((match) => lowerAssetName.includes(match.toLowerCase()));

        if (hasMatch) {
          detectedPlatform = platform as Targets;
          break;
        }
      }
    }

    if (!detectedPlatform) {
      return null;
    }

    // Find architecture based on asset name patterns
    let detectedArch: Arches | null = null;

    for (const [arch, patterns] of Object.entries(ARCH_FILTERS)) {
      if (patterns.some((pattern) => lowerAssetName.includes(pattern.toLowerCase()))) {
        detectedArch = arch as Arches;

        break;
      }
    }

    if (!detectedArch) {
      return null;
    }

    const result = {
      target: detectedPlatform,
      arch: detectedArch,
    };

    return result;
  }

  private async findSignature(assets: GitHubAsset[], mainAsset: GitHubAsset): Promise<string | undefined> {
    const mainAssetName = mainAsset.name;

    // Look for the .sig file: assetName.sig
    const signatureAsset = assets.find((a) => a.name === `${mainAssetName}.sig`);

    if (!signatureAsset) {
      return undefined;
    }

    try {
      // Use cached HTTP client to fetch signature content as text
      const signature = await fetch(signatureAsset.browser_download_url);
      return signature.text();
    } catch (error) {
      console.error(`Failed to fetch signature for ${mainAssetName}:`, error);
      // Fallback to URL if signature content can't be fetched
      return signatureAsset.browser_download_url;
    }
  }

  private getPlatformKey(target: string, arch: string): string {
    return `${target}-${arch}`;
  }
}
