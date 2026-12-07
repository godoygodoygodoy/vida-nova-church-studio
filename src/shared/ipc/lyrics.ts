import type { LyricDocument } from "../../modules/lyrics/types";
import type { PresentationResult } from "./presentations";
import type { LiveCommand } from "./projection";

export type LyricsSession = {
  id: string; document: LyricDocument; index: number; mode: "manual"; time: number;
  changedAt: number; paused: boolean; black: boolean; visualizer: "sonnet";
  settings: { fontScale: number }; theme: "vncs"; metadata: { title?: string; artist?: string };
};
export type LyricsSnapshot = { sequence: number; active: LyricsSession | null };
export type LyricsOutputApi = {
  state(): Promise<PresentationResult<LyricsSnapshot>>;
  subscribe(listener: (state: LyricsSnapshot) => void): () => void;
};
export type LyricsApi = LyricsOutputApi & {
  start(doc: LyricDocument, index: number): Promise<PresentationResult<LyricsSnapshot>>;
  command(action: LiveCommand): Promise<PresentationResult<LyricsSnapshot>>;
  jump(index: number): Promise<PresentationResult<LyricsSnapshot>>;
};
