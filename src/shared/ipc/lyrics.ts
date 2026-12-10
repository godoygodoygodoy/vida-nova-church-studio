import type { LyricDocument } from "../../modules/lyrics/types";
import type { PresentationResult } from "./presentations";
import type { LiveCommand } from "./projection";

export type SonnetTuning = {
  cameraIntensity: number;
  typographyMotion: number;
  mgDensity: number;
  enableTransitions: boolean;
};
export type LumiereTuning = { lightIntensity: number; fogDensity: number; darkField: number };
export type TemperaTuning = { cameraIntensity: number; glyphMotion: number; showCornerMarks: boolean; enableTransitions: boolean };
export type StillTuning = { lyricsFontScale: number; subtitleFontScale: number; hideTranslationSubtitle: boolean };
export type ClassicTuning = { enableWordRotation: boolean; breathingFloatMultiplier: number; wordSpacing: number };
export type TiltTuning = { splitProbability: number; tiltStyleProbability: number; colorScheme: "default" | "swap" | "accentAll" | "primaryAll" };
export type OriginalVisualizer = "sonnet" | "lumiere" | "tempera" | "still" | "classic" | "tilt";
export type ProjectionColors = { backgroundColor: string; primaryColor: string; secondaryColor: string; accentColor: string };
export type ProjectionPalette = { name: string; colors: ProjectionColors };
export type ProjectionPaletteSettings = { active: ProjectionColors | null; saved: ProjectionPalette[] };
export type LatentStyle = { style: "classic"; tuning?: ClassicTuning } | { style: "tilt"; tuning?: TiltTuning };

export type LyricsSession = {
  id: string; document: LyricDocument; index: number; mode: "manual"; time: number;
  changedAt: number; paused: boolean; black: boolean;
  theme: "vncs"; metadata: { title?: string; artist?: string };
  colors?: ProjectionColors;
} & ({
  visualizer: "sonnet"; settings: { fontScale: number; tuning?: SonnetTuning };
} | {
  visualizer: "lumiere"; settings: { fontScale: number; tuning?: LumiereTuning };
} | {
  visualizer: "tempera"; settings: { fontScale: number; tuning?: TemperaTuning };
} | {
  visualizer: "still"; settings: { fontScale: number; tuning?: StillTuning };
} | {
  visualizer: "classic"; settings: { fontScale: number; tuning?: ClassicTuning };
} | {
  visualizer: "tilt"; settings: { fontScale: number; tuning?: TiltTuning };
});
export type LyricsSnapshot = { sequence: number; active: LyricsSession | null };
export type LyricsOutputApi = {
  state(): Promise<PresentationResult<LyricsSnapshot>>;
  subscribe(listener: (state: LyricsSnapshot) => void): () => void;
};
export type LyricsApi = LyricsOutputApi & {
  getProjectionPalette(style: OriginalVisualizer): Promise<PresentationResult<ProjectionPaletteSettings>>;
  saveProjectionPalette(style: OriginalVisualizer, settings: ProjectionPaletteSettings): Promise<PresentationResult<ProjectionPaletteSettings>>;
  getSonnetTuning(): Promise<PresentationResult<SonnetTuning | null>>;
  saveSonnetTuning(tuning: SonnetTuning | null): Promise<PresentationResult<SonnetTuning | null>>;
  getLumiereTuning(): Promise<PresentationResult<LumiereTuning | null>>;
  saveLumiereTuning(tuning: LumiereTuning | null): Promise<PresentationResult<LumiereTuning | null>>;
  getTemperaTuning(): Promise<PresentationResult<TemperaTuning | null>>;
  saveTemperaTuning(tuning: TemperaTuning | null): Promise<PresentationResult<TemperaTuning | null>>;
  getStillTuning(): Promise<PresentationResult<StillTuning | null>>;
  saveStillTuning(tuning: StillTuning | null): Promise<PresentationResult<StillTuning | null>>;
  getClassicTuning(): Promise<PresentationResult<ClassicTuning | null>>;
  saveClassicTuning(tuning: ClassicTuning | null): Promise<PresentationResult<ClassicTuning | null>>;
  getTiltTuning(): Promise<PresentationResult<TiltTuning | null>>;
  saveTiltTuning(tuning: TiltTuning | null): Promise<PresentationResult<TiltTuning | null>>;
  switchVisualizer(visualizer: OriginalVisualizer): Promise<PresentationResult<LyricsSnapshot>>;
  archive(bytes: Uint8Array): Promise<{ ok: true; files: { name: string; bytes: Uint8Array<ArrayBuffer> }[] } | { ok: false; message: string }>;
  start(doc: LyricDocument, index: number, visualizer?: OriginalVisualizer): Promise<PresentationResult<LyricsSnapshot>>;
  command(action: LiveCommand): Promise<PresentationResult<LyricsSnapshot>>;
  jump(index: number): Promise<PresentationResult<LyricsSnapshot>>;
};
