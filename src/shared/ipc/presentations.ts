import type { MotionSpec, VisualLayer } from "./motion";

export type AdvanceMode = "manual" | "automatic" | "custom";
export type Slide = {
  id: string;
  text: string;
  section?: string;
  background: string;
  color: string;
  font: "Arial" | "Georgia" | "Verdana";
  size: number;
  weight: number;
  align: "left" | "center" | "right";
  vertical: "start" | "center" | "end";
  spacing: number;
  lineHeight: number;
  margin: number;
  opacity: number;
  mediaId: string | null;
  mediaType?: "image" | "video";
  videoAudio?: boolean;
  motion?: MotionSpec;
  backgroundMotion?: MotionSpec;
  layers?: VisualLayer[];
  particles?: number;
  advance: "inherit" | "manual" | "automatic";
  duration: number;
  transition: "cut" | "fade" | "slide" | "zoom" | "reveal";
};

export type Presentation = {
  version: 1;
  id: string;
  title: string;
  mode: AdvanceMode;
  interval: number;
  slides: Slide[];
};

export type PresentationRecord = Presentation & { createdAt: string; updatedAt: string };
export type PresentationResult<T> = { ok: true; value: T } | {
  ok: false; code: "FORBIDDEN" | "INVALID_ARGUMENT" | "STORAGE_UNAVAILABLE"; message?: string;
};

export type PresentationApi = {
  list(): Promise<PresentationResult<PresentationRecord[]>>;
  save(document: Presentation): Promise<PresentationResult<PresentationRecord>>;
  remove(id: string): Promise<PresentationResult<boolean>>;
};
