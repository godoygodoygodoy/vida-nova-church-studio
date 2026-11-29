import type { CSSProperties } from "react";
import type { LyricDocument, LyricLine, LyricVisualizerMode, LyricVisualizerSettings } from "./types";
import { getLineGraphemes } from "./graphemes";

export const lyricVisualizerModes: { id: LyricVisualizerMode; label: string; description: string }[] = [
  { id: "fume", label: "Fume", description: "Texto atmosférico com dispersão e desfoque." },
  { id: "luminous", label: "Luminous", description: "Preenchimento progressivo e brilho." },
  { id: "mindscape", label: "Mindscape", description: "Profundidade e foco espacial nas linhas." },
  { id: "partita", label: "Partita", description: "Palavras distribuídas pela cadência." },
  { id: "cappella", label: "Cappella", description: "Voz principal e vocais de apoio em planos separados." },
  { id: "tilt", label: "Tilt", description: "Perspectiva e inclinação tipográfica." },
  { id: "diorama", label: "Diorama", description: "Composição em camadas com sensação de cenário." },
  { id: "pendolo", label: "Pendolo", description: "Oscilação suave sincronizada ao tempo." },
];

export type LyricsVisualizerProps = {
  document: LyricDocument;
  time: number;
  settings: LyricVisualizerSettings;
};

function lineProgress(line: LyricLine, time: number) {
  if (time <= line.startTime) return 0;
  if (time >= line.endTime) return 1;
  return (time - line.startTime) / Math.max(0.001, line.endTime - line.startTime);
}

function LyricText({ line, time, mode }: { line: LyricLine; time: number; mode: LyricVisualizerMode }) {
  const graphemes = getLineGraphemes(line);
  if (!graphemes.length) return <span>{line.text}</span>;
  return <span className="vncs-lyric-graphemes">{graphemes.map((item, index) => {
    const progress = item.endTime <= item.startTime ? Number(time >= item.startTime) :
      Math.min(1, Math.max(0, (time - item.startTime) / (item.endTime - item.startTime)));
    return <span key={index} className={progress >= 1 ? "is-sung" : progress > 0 ? "is-active" : "is-upcoming"}
      style={{ "--lyric-progress": progress } as CSSProperties}>{item.text}</span>;
  })}</span>;
}

export function LyricsVisualizer({ document, time, settings }: LyricsVisualizerProps) {
  const activeIndex = document.lines.findIndex((line) => time >= line.startTime && time <= line.endTime);
  const index = activeIndex >= 0 ? activeIndex : document.lines.findIndex((line) => line.startTime > time);
  const current = index >= 0 ? document.lines[index] : document.lines.at(-1);
  const previous = index > 0 ? document.lines[index - 1] : undefined;
  const next = index >= 0 ? document.lines[index + 1] : undefined;
  const style = {
    "--lyrics-accent": settings.accent,
    "--lyrics-secondary": settings.secondary,
    "--lyrics-font": settings.fontFamily,
    "--lyrics-scale": settings.fontScale,
    "--lyrics-spacing": `${settings.lineSpacing}em`,
    "--lyrics-dim": settings.backgroundDim,
    "--lyrics-intensity": settings.motionIntensity,
  } as CSSProperties;

  return <main className={`vncs-lyrics-stage mode-${settings.mode}`} style={style}>
    <div className="vncs-lyrics-backdrop" aria-hidden="true" />
    <div className="vncs-lyrics-scene">
      {settings.mode === "diorama" && <div className="vncs-diorama-horizon" aria-hidden="true" />}
      {previous && <div className="vncs-lyric-line is-previous"><span>{previous.text}</span></div>}
      {current && <div className="vncs-lyric-line is-current" key={current.id}>
        <LyricText line={current} time={time} mode={settings.mode} />
      </div>}
      {next && <div className="vncs-lyric-line is-next"><span>{next.text}</span></div>}
    </div>
    <span className="vncs-lyrics-progress" style={{ transform: `scaleX(${current ? lineProgress(current, time) : 0})` }} />
  </main>;
}

export const defaultLyricVisualizerSettings: LyricVisualizerSettings = {
  mode: "luminous", accent: "#a300e6", secondary: "#6d9cff", fontFamily: "Arial, sans-serif",
  fontScale: 1, lineSpacing: 0.35, backgroundDim: 0.68, motionIntensity: 1,
};
