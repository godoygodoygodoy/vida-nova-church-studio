/**
 * VNCS Lyrics Engine
 * Original integration layer inspired by the architecture documented by Folia.
 * No Folia source files are copied into this module.
 */
export type LyricGrapheme = {
  text: string;
  startTime: number;
  endTime: number;
  wordIndex: number;
};

export type LyricSyllable = {
  text: string;
  startTime: number;
  endTime: number;
};

export type LyricWord = {
  text: string;
  startTime: number;
  endTime: number;
  syllables?: LyricSyllable[];
};

export type LyricLine = {
  id: string;
  text: string;
  startTime: number;
  endTime: number;
  words: LyricWord[];
  backgroundVocal?: boolean;
  translation?: string;
  isChorus?: boolean;
};

export type LyricDocument = {
  version: 1;
  sourceFormat: "lrc" | "enhanced-lrc" | "vtt" | "ttml" | "plain";
  title?: string;
  artist?: string;
  offsetMs: number;
  duration: number;
  lines: LyricLine[];
};

export type LyricVisualizerMode =
  | "fume"
  | "luminous"
  | "mindscape"
  | "partita"
  | "cappella"
  | "tilt"
  | "diorama"
  | "pendolo";

export type LyricVisualizerSettings = {
  mode: LyricVisualizerMode;
  accent: string;
  secondary: string;
  fontFamily: string;
  fontScale: number;
  lineSpacing: number;
  backgroundDim: number;
  motionIntensity: number;
};
