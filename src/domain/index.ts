import type { Infrastructure } from "../infrastructure/types";
import { TauriReleasesService } from "./tauri-releases-service";
import type { Domain } from "./types";

export function createDomain(infrastructure: Infrastructure): Domain {
  const tauriReleasesService = new TauriReleasesService(infrastructure);
  return {
    tauriReleasesService,
  };
}
