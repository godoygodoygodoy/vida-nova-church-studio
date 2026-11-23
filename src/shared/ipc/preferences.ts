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

export type PreferencesChannels = {
  get: "preferences:dashboard:get";
  update: "preferences:dashboard:update";
};

export type StudioApi = {
  preferences: {
    getDashboard(): Promise<PreferencesResult>;
    updateDashboard(preferences: DashboardPreferences): Promise<PreferencesResult>;
  };
};

declare global {
  interface Window {
    studio?: StudioApi;
  }
}
