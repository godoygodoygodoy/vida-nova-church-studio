import type { LyricsOutputApi } from "./lyrics";
import type { PresentationRecord, PresentationResult, Slide } from "./presentations";

export type OutputRole = "screen" | "stage";
export type Monitor = { id: number; label: string; width: number; height: number; scale: number };
export type ShortcutAction = "next" | "previous" | "togglePause" | "black" | "stop" | "start" | "selectContent";
export type OutputProfile = {
  screen: number | null; stage: number | null; operator: number | null;
  stageBackground: string; stageNext: boolean; stageIdleText: string; shortcuts: Record<ShortcutAction, string>;
};
export type ProjectionState = {
  sequence: number; title: string; index: number; count: number;
  current: Slide | null; next: Slide | null; previous: Slide | null;
  paused: boolean; black: boolean; startedAt: number; deadline: number | null;
  outputs: OutputRole[];
  stageBackground: string; stageNext: boolean; stageIdleText: string; shortcuts: Record<ShortcutAction, string>;
  sections: { name: string; index: number }[];
};
export type LiveCommand = "next" | "previous" | "pause" | "resume" | "black" | "stop";
export type OutputApi = {
  state(): Promise<PresentationResult<ProjectionState>>;
  subscribe(listener: (state: ProjectionState) => void): () => void;
};
export type ProjectionApi = OutputApi & {
  start(id: string, index: number): Promise<PresentationResult<ProjectionState>>;
  startSong(id: string, index: number): Promise<PresentationResult<ProjectionState>>;
  command(command: LiveCommand): Promise<PresentationResult<ProjectionState>>;
  jump(index: number): Promise<PresentationResult<ProjectionState>>;
  monitors(): Promise<PresentationResult<{ monitors: Monitor[]; profile: OutputProfile }>>;
  configure(profile: OutputProfile): Promise<PresentationResult<OutputProfile>>;
  show(role: OutputRole): Promise<PresentationResult<ProjectionState>>;
  identify(): Promise<PresentationResult<boolean>>;
};

export type LivePublication = Pick<PresentationRecord, "title" | "mode" | "interval" | "slides">;

declare global {
  interface Window {
    studioOutput?: OutputApi & { lyrics: LyricsOutputApi };
  }
}
