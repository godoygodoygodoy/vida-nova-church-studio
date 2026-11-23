import type { PresentationResult } from "./presentations";

export type StorageApi = {
  info(): Promise<PresentationResult<{ version: string; schema: number; media: number }>>;
  backup(): Promise<PresentationResult<{ path: string } | null>>;
  restore(): Promise<PresentationResult<{ recovery: string | null; mediaCount: number } | null>>;
  copyReference(text: string): Promise<PresentationResult<boolean>>;
};
