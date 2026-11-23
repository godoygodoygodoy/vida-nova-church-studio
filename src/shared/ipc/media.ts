import type { PresentationResult } from "./presentations";

export type MediaKind = "images" | "videos" | "backgrounds" | "models" | "other";
export type MediaAsset = {
  id: string;
  kind: MediaKind;
  original_name: string;
  size: number;
  display: "image" | "video" | "model" | null;
  used: boolean;
};
export type MediaApi = {
  list(): Promise<PresentationResult<MediaAsset[]>>;
  import(kind: MediaKind): Promise<PresentationResult<MediaAsset[]>>;
  organize(id: string, kind: MediaKind, name: string): Promise<PresentationResult<MediaAsset>>;
  remove(id: string): Promise<PresentationResult<boolean>>;
};

export const mediaUrl = (id: string) => `vncs-media://asset/${id}`;
