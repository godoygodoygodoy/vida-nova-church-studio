/**
 * VNCS -> Folia compatibility boundary.
 *
 * Upstream types are imported from the pinned submodule, never copied into VNCS.
 * Keep host-specific persistence and player state out of the upstream source tree.
 */
import type { Line } from "../../../vendor/folia-source/src/types";
import type { LyricDocument, LyricLine } from "./types";

/** Convert a VNCS lyric document to the timed-line contract consumed by Folia renderers. */
export function toFoliaLines(document: LyricDocument): Line[] {
  return document.lines.map((line: LyricLine): Line => ({
    id: line.id,
    fullText: line.text,
    startTime: line.startTime,
    endTime: line.endTime,
    words: line.words.map((word) => ({
      text: word.text,
      startTime: word.startTime,
      endTime: word.endTime,
      ...(word.syllables?.length
        ? {
            syllables: word.syllables.map((syllable) => ({
              text: syllable.text,
              startTime: syllable.startTime,
              endTime: syllable.endTime,
            })),
          }
        : {}),
    })),
    ...(line.translation ? { translation: line.translation } : {}),
    ...(line.isChorus ? { isChorus: true } : {}),
  }));
}

/**
 * Find the line Folia should consider current for a playback time in seconds.
 * Returns -1 for an empty document and the last line after the final lyric.
 */
export function getFoliaCurrentLineIndex(lines: readonly Line[], time: number): number {
  if (lines.length === 0) return -1;

  const safeTime = Number.isFinite(time) ? Math.max(0, time) : 0;
  let low = 0;
  let high = lines.length - 1;

  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (lines[middle].endTime < safeTime) low = middle + 1;
    else high = middle;
  }

  if (safeTime > lines[lines.length - 1].endTime) return lines.length - 1;
  return low;
}
