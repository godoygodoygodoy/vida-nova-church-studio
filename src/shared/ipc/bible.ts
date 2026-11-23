import type { PresentationResult } from "./presentations";

export type BibleBook = { id: string; name: string; chapters: number[] };
export type BibleVerse = { book: string; bookName: string; chapter: number; number: string; text: string };
export type BibleApi = {
  books(): Promise<PresentationResult<BibleBook[]>>;
  chapter(book: string, chapter: number): Promise<PresentationResult<BibleVerse[]>>;
  search(query: string): Promise<PresentationResult<BibleVerse[]>>;
};
