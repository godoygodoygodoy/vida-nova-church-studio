import type { LyricDocument, LyricLine, LyricWord } from "./types";

const clampTime = (value: number) => Math.max(0, Number.isFinite(value) ? value : 0);
const makeId = (index: number, time: number) => `lyric-${index}-${Math.round(time * 1000)}`;

function splitTimedWords(text: string, startTime: number, endTime: number): LyricWord[] {
  const tokens = text.match(/\S+\s*/gu) ?? [];
  if (!tokens.length) return [];
  const weights = tokens.map((token) => Math.max(1, Array.from(token.trim()).length));
  const total = weights.reduce((sum, value) => sum + value, 0);
  let cursor = startTime;
  return tokens.map((token, index) => {
    const next = index === tokens.length - 1 ? endTime : cursor + (endTime - startTime) * weights[index] / total;
    const word = { text: token, startTime: cursor, endTime: Math.max(cursor, next) };
    cursor = next;
    return word;
  });
}

function parseTimestamp(value: string): number | null {
  const match = value.trim().match(/^(?:(\d+):)?(\d{1,2}):(\d{2})(?:[.,](\d{1,3}))?$/);
  if (!match) return null;
  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);
  const fraction = Number((match[4] ?? "0").padEnd(3, "0")) / 1000;
  return hours * 3600 + minutes * 60 + seconds + fraction;
}

function parseEnhancedWords(text: string, lineStart: number, lineEnd: number): LyricWord[] {
  const markers = [...text.matchAll(/<((?:\d{1,2}:)?\d{1,2}:\d{2}(?:[.,]\d{1,3})?)>/g)];
  if (!markers.length) return splitTimedWords(text, lineStart, lineEnd);
  const words: LyricWord[] = [];
  const firstMarker = markers[0].index ?? 0;
  const prefix = text.slice(0, firstMarker).trim();
  if (prefix) words.push(...splitTimedWords(prefix, lineStart, parseTimestamp(markers[0][1]) ?? lineStart));
  markers.forEach((marker, index) => {
    const start = parseTimestamp(marker[1]) ?? lineStart;
    const contentStart = (marker.index ?? 0) + marker[0].length;
    const contentEnd = index + 1 < markers.length ? (markers[index + 1].index ?? text.length) : text.length;
    const content = text.slice(contentStart, contentEnd);
    const nextStart = index + 1 < markers.length ? parseTimestamp(markers[index + 1][1]) ?? lineEnd : lineEnd;
    const token = content.trim();
    if (token) words.push({ text: token + (content.match(/\s+$/u)?.[0] ?? ""), startTime: start, endTime: Math.max(start, nextStart) });
  });
  return words;
}

export function parseLrc(input: string): LyricDocument {
  const lines: LyricLine[] = [];
  let title: string | undefined;
  let artist: string | undefined;
  let offsetMs = 0;
  const raw: { time: number; text: string; enhanced: boolean }[] = [];

  for (const sourceLine of input.replace(/^\uFEFF/u, "").split(/\r?\n/u)) {
    const meta = sourceLine.match(/^\[(ti|ar|offset):([^\]]*)\]/iu);
    if (meta) {
      const key = meta[1].toLowerCase();
      if (key === "ti") title = meta[2].trim();
      if (key === "ar") artist = meta[2].trim();
      if (key === "offset") offsetMs = Number(meta[2]) || 0;
    }
    const timestamps = [...sourceLine.matchAll(/\[(\d{1,2}:\d{2}(?:[.:]\d{1,3})?)\]/g)];
    for (const stamp of timestamps) {
      const time = parseTimestamp(stamp[1].replace(".", ":").replace(/:(\d{1,3})$/u, ".$1"));
      if (time === null) continue;
      const text = sourceLine.slice((stamp.index ?? 0) + stamp[0].length).replace(/\[[^\]]*\]/g, "").trim();
      if (text) raw.push({ time: clampTime(time + offsetMs / 1000), text, enhanced: /<\d{1,2}:\d{2}/u.test(text) });
    }
  }

  raw.sort((a, b) => a.time - b.time);
  raw.forEach((item, index) => {
    const next = raw[index + 1];
    const endTime = Math.max(item.time, next?.time ?? item.time + 5);
    lines.push({
      id: makeId(index, item.time),
      text: item.text.replace(/<((?:\d{1,2}:)?\d{1,2}:\d{2}(?:[.,]\d{1,3})?)>/g, "").trim(),
      startTime: item.time,
      endTime,
      words: item.enhanced ? parseEnhancedWords(item.text, item.time, endTime) : splitTimedWords(item.text, item.time, endTime),
    });
  });

  return { version: 1, sourceFormat: raw.some((item) => item.enhanced) ? "enhanced-lrc" : "lrc", title, artist, offsetMs, duration: lines.at(-1)?.endTime ?? 0, lines };
}

export function parseVtt(input: string): LyricDocument {
  const lines: LyricLine[] = [];
  const blocks = input.replace(/^\uFEFF/u, "").replace(/\r/g, "").split(/\n\s*\n/u);
  for (const block of blocks) {
    const rows = block.split("\n").map((row) => row.trim()).filter(Boolean);
    const timingIndex = rows.findIndex((row) => row.includes("-->"));
    if (timingIndex < 0) continue;
    const [startRaw, endRaw] = rows[timingIndex].split("-->").map((part) => part.trim().split(/\s+/u)[0]);
    const startTime = parseTimestamp(startRaw);
    const endTime = parseTimestamp(endRaw);
    if (startTime === null || endTime === null || endTime < startTime) continue;
    const text = rows.slice(timingIndex + 1).join("\n").trim();
    if (!text) continue;
    const words = parseEnhancedWords(text, startTime, endTime);
    lines.push({ id: makeId(lines.length, startTime), text: text.replace(/<\d{1,2}:\d{2}:\d{2}\.\d{3}>/g, "").trim(), startTime, endTime, words });
  }
  lines.sort((a, b) => a.startTime - b.startTime);
  return { version: 1, sourceFormat: "vtt", offsetMs: 0, duration: lines.at(-1)?.endTime ?? 0, lines };
}

export function parsePlainLyrics(input: string, group: 2 | 4): LyricDocument {
  const lines: LyricLine[] = [];
  const stanzas = input.replace(/^\uFEFF/u, "").replace(/\r\n?/g, "\n").trim().split(/\n[ \t]*\n+/u);
  for (const stanza of stanzas) {
    const rows = stanza.split("\n");
    for (let start = 0; start < rows.length; start += group) {
      const text = rows.slice(start, start + group).join("\n").trim();
      if (!text) continue;
      const startTime = lines.length * 5;
      const endTime = startTime + 5;
      lines.push({ id: makeId(lines.length, startTime), text, startTime, endTime, words: splitTimedWords(text, startTime, endTime) });
    }
  }
  return { version: 1, sourceFormat: "plain", offsetMs: 0, duration: lines.at(-1)?.endTime ?? 0, lines };
}

export function parseTtml(input: string): LyricDocument {
  if (typeof DOMParser === "undefined") throw new Error("TTML precisa ser interpretado em um ambiente com DOMParser.");
  const xml = new DOMParser().parseFromString(input, "application/xml");
  if (xml.querySelector("parsererror")) throw new Error("Arquivo TTML inválido.");
  const toSeconds = (value: string | null) => {
    if (!value) return 0;
    const clock = parseTimestamp(value);
    if (clock !== null) return clock;
    const offset = value.match(/^(\d+(?:\.\d+)?)(ms|s)$/u);
    if (offset) return Number(offset[1]) / (offset[2] === "ms" ? 1000 : 1);
    return 0;
  };
  const nodes = [...xml.getElementsByTagNameNS("*", "p")];
  const lines: LyricLine[] = nodes.map((node, index) => {
    const startTime = toSeconds(node.getAttribute("begin"));
    const endTime = Math.max(startTime, toSeconds(node.getAttribute("end")));
    const spans = [...node.getElementsByTagNameNS("*", "span")];
    const timed = spans.filter((span) => span.hasAttribute("begin"));
    const words = timed.map((span) => {
      const start = toSeconds(span.getAttribute("begin"));
      const end = Math.max(start, toSeconds(span.getAttribute("end")));
      return { text: span.textContent ?? "", startTime: start, endTime: end, syllables: [{ text: span.textContent ?? "", startTime: start, endTime: end }] };
    });
    const text = node.textContent?.trim() ?? "";
    return { id: makeId(index, startTime), text, startTime, endTime, words: words.length ? words : splitTimedWords(text, startTime, endTime) };
  }).filter((line) => line.text.length > 0).sort((a, b) => a.startTime - b.startTime);
  return { version: 1, sourceFormat: "ttml", offsetMs: 0, duration: lines.at(-1)?.endTime ?? 0, lines };
}
