import type { LyricGrapheme, LyricLine, LyricWord } from "./types";

const segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl
  ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
  : null;

export function splitGraphemes(value: string): string[] {
  if (!value) return [];
  return segmenter ? Array.from(segmenter.segment(value), (part) => part.segment) : Array.from(value);
}

export function getWordGraphemes(word: LyricWord, wordIndex: number): LyricGrapheme[] {
  const syllables = word.syllables?.length ? word.syllables : [{ text: word.text, startTime: word.startTime, endTime: word.endTime }];
  return syllables.flatMap((syllable) => {
    const chars = splitGraphemes(syllable.text);
    const duration = Math.max(0, syllable.endTime - syllable.startTime);
    return chars.map((text, index) => ({
      text,
      startTime: syllable.startTime + duration * index / Math.max(chars.length, 1),
      endTime: syllable.startTime + duration * (index + 1) / Math.max(chars.length, 1),
      wordIndex,
    }));
  });
}

export function getLineGraphemes(line: LyricLine): LyricGrapheme[] {
  if (!line.words.length) {
    const chars = splitGraphemes(line.text);
    const duration = Math.max(0, line.endTime - line.startTime);
    return chars.map((text, index) => ({
      text,
      startTime: line.startTime + duration * index / Math.max(chars.length, 1),
      endTime: line.startTime + duration * (index + 1) / Math.max(chars.length, 1),
      wordIndex: -1,
    }));
  }
  return line.words.flatMap((word, index) => getWordGraphemes(word, index));
}
