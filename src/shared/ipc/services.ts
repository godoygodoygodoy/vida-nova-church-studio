import type { AdvanceMode, PresentationResult } from "./presentations";

export type SongSlideTiming = { advance: "inherit" | "manual" | "automatic"; duration: number };
export type SongSection = { id: string; name: string; slides: string[]; timing?: (SongSlideTiming | null)[] };
export type Song = {
  id: string; title: string; artist: string; composer: string; key: string; notes: string;
  mode: AdvanceMode; interval: number; sections: SongSection[];
  source?: { provider: "MusicBrainz"; id: string };
};
export type SongRecord = Song & { usedAt: string | null };
export type SongMatch = { id: string; title: string; artist: string };
export type SongApi = {
  list(): Promise<PresentationResult<SongRecord[]>>;
  save(song: Song): Promise<PresentationResult<SongRecord>>;
  remove(id: string): Promise<PresentationResult<boolean>>;
  searchOnline(query: string): Promise<PresentationResult<SongMatch[]>>;
  searchGoogle(query: string): Promise<PresentationResult<boolean>>;
};
export type ServiceItem = { id: string; name: string; kind: string; content: "none" | "song" | "presentation" | "bible"; contentId: string | null };
export type Service = { id: string; title: string; date: string; notes: string; items: ServiceItem[] };
export type ServiceApi = {
  list(): Promise<PresentationResult<Service[]>>;
  save(service: Service): Promise<PresentationResult<Service>>;
  remove(id: string): Promise<PresentationResult<boolean>>;
};
