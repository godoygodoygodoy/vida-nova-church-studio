import type { SongSection } from "../../shared/ipc/services";

/** Split pasted lyrics into projection slides, preserving stanza boundaries. */
export function splitLyricsIntoSlides(input: string, linesPerSlide: 2 | 4 = 4): string[] {
  if (linesPerSlide !== 2 && linesPerSlide !== 4) throw new RangeError("Use 2 or 4 lines per slide.");
  const normalized = input.replace(/\r\n?/g, "\n").trim();
  if (!normalized) return [];
  const slides: string[] = [];
  for (const paragraph of normalized.split(/\n\s*\n/g)) {
    const lines = paragraph.split("\n").map((line) => line.trim()).filter(Boolean);
    for (let index = 0; index < lines.length; index += linesPerSlide) {
      slides.push(lines.slice(index, index + linesPerSlide).join("\n"));
    }
  }
  return slides;
}

/** Move a lyric slide and its timing metadata together. */
export function moveSongSlide(section: SongSection, index: number, delta: -1 | 1): SongSection {
  const target = index + delta;
  if (index < 0 || index >= section.slides.length || target < 0 || target >= section.slides.length) return section;
  const slides = [...section.slides];
  [slides[index], slides[target]] = [slides[target], slides[index]];
  if (!section.timing) return { ...section, slides };
  const timing = section.slides.map((_, position) => section.timing?.[position] ?? null);
  [timing[index], timing[target]] = [timing[target], timing[index]];
  return { ...section, slides, timing };
}
