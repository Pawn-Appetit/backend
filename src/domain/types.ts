import semver from "semver";
import { z } from "zod";

export const SemVerString = z.string().refine((val) => semver.valid(val) !== null, {
  message: "Invalid semantic version",
});
export type SemVerString = z.infer<typeof SemVerString>;

export const PROJECTS = ["pawn-appetit"] as const; // Support in case we add more tauri projects later on.
export const ProjectsEnum = z.enum(PROJECTS);
export type Projects = z.infer<typeof ProjectsEnum>;

export const TARGETS = ["windows", "darwin", "linux"] as const;
export const TargetsEnum = z.enum(TARGETS);
export type Targets = z.infer<typeof TargetsEnum>;

export const ARCHES = ["x86_64", "i686", "aarch64", "armv7"] as const;
export const ArchesEnum = z.enum(ARCHES);
export type Arches = z.infer<typeof ArchesEnum>;

// Tauri Updater v2 API Schemas - Based on: https://v2.tauri.app/plugin/updater/
export const TauriReleasesParamsSchema = z.object({
  project: ProjectsEnum,
  target: TargetsEnum,
  arch: ArchesEnum,
  current_version: SemVerString,
});
export type TauriReleasesParams = z.infer<typeof TauriReleasesParamsSchema>;

export const CheckForUpdatesParams = TauriReleasesParamsSchema.extend({
  include_prereleases: z.boolean().optional(),
});
export type CheckForUpdatesParams = z.infer<typeof CheckForUpdatesParams>;

export const TauriReleasesResponseSchema = z.object({
  version: SemVerString,
  pub_date: z.string().optional(),
  url: z.string().url(),
  signature: z.string(),
  notes: z.string().nullable().optional(),
});
export type TauriReleasesResponse = z.infer<typeof TauriReleasesResponseSchema>;
export type CheckForUpdatesReturn = z.infer<typeof TauriReleasesResponseSchema>;

export interface ITauriReleasesService {
  checkForUpdates: (params: CheckForUpdatesParams) => Promise<CheckForUpdatesReturn | undefined>;
}

export interface Domain {
  tauriReleasesService: ITauriReleasesService;
}
