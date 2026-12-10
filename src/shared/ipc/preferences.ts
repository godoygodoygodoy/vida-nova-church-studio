import type { PresentationApi } from "./presentations";
import type { MediaApi } from "./media";
import type { ProjectionApi } from "./projection";
import type { BibleApi } from "./bible";
import type { ServiceApi, SongApi } from "./services";
import type { MotionApi } from "./motion";
import type { StorageApi } from "./storage";

export type DashboardPreferences = {
  showRecentActivity: boolean;
};

export type PreferencesError =
  | "INVALID_ARGUMENT"
  | "FORBIDDEN"
  | "STORAGE_UNAVAILABLE"
  | "COMMUNICATION_FAILED";

export type PreferencesResult =
  | { ok: true; value: DashboardPreferences }
  | { ok: false; code: PreferencesError };

export type AppearanceMode = "system" | "light" | "dark";
export type AppearancePalette = [string, string, string, string];
export type Appearance = { mode: AppearanceMode; palette: AppearancePalette };
export type AppearanceResult = { ok: true; value: Appearance | null } | { ok: false; code: PreferencesError };

export type PreferencesChannels = {
  get: "preferences:dashboard:get";
  update: "preferences:dashboard:update";
};

export type StudioApi = {
  lyrics: import("./lyrics").LyricsApi;
  presentations: PresentationApi;
  media: MediaApi;
  projection: ProjectionApi;
  bible: BibleApi;
  songs: SongApi;
  services: ServiceApi;
  motion: MotionApi;
  storage: StorageApi;
  preferences: {
    getAppearance(): Promise<AppearanceResult>;
    saveAppearance(appearance: Appearance): Promise<AppearanceResult>;
    getDashboard(): Promise<PreferencesResult>;
    updateDashboard(preferences: DashboardPreferences): Promise<PreferencesResult>;
  };
};

declare global {
  interface Window {
    studio?: StudioApi;
  }
}
