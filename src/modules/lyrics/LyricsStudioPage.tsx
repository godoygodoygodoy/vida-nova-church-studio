import { useEffect, useMemo, useRef, useState } from "react";
import { SonnetPreview } from "./SonnetPreview";
import { LyricsLiveControls } from "./LyricsLiveControls";
import { parseLrc, parseTtml, parseVtt } from "./parser";
import { defaultLyricVisualizerSettings, lyricVisualizerModes, LyricsVisualizer } from "./visualizers";
import type { LyricDocument, LyricVisualizerMode } from "./types";

const demoLyrics = `[ti:Uma nova canção]
[ar:VNCS Demo]
[00:00.00]Quando a noite chegar
[00:04.00]Tua luz vai me guiar
[00:08.00]E em cada novo amanhecer
[00:12.00]Tua graça vou viver`;

export function LyricsStudioPage() {
  const [document, setDocument] = useState<LyricDocument>(() => parseLrc(demoLyrics));
  const [mode, setMode] = useState<LyricVisualizerMode | "sonnet">("luminous");
  const [time, setTime] = useState(2);
  const [playbackMode, setPlaybackMode] = useState<"manual" | "audio">("manual");
  const [message, setMessage] = useState("Prévia de demonstração. Importe um arquivo de letras sincronizadas para testar.");
  const [audioUrl, setAudioUrl] = useState<string>();
  const audioRef = useRef<HTMLAudioElement>(null);
  const frameRef = useRef<number>(0);
  useEffect(() => () => { if (audioUrl) URL.revokeObjectURL(audioUrl); }, [audioUrl]);
  useEffect(() => () => cancelAnimationFrame(frameRef.current), []);
  const settings = useMemo(() => ({ ...defaultLyricVisualizerSettings, mode: mode === "sonnet" ? defaultLyricVisualizerSettings.mode : mode }), [mode]);
  const currentLineIndex = document.lines.reduce((active, line, index) => line.startTime <= time ? index : active, -1);

  function stepLine(delta: -1 | 1) {
    const next = Math.max(0, Math.min(document.lines.length - 1, currentLineIndex + delta));
    const line = document.lines[next];
    if (line) setTime(line.startTime);
  }

  function importAudio(file?: File) {
    if (!file) return;
    setAudioUrl(URL.createObjectURL(file));
    setMessage(`Áudio carregado: ${file.name}. A sincronização usa o relógio real do arquivo.`);
  }

  function syncAudioFrame() {
    cancelAnimationFrame(frameRef.current);
    const tick = () => {
      if (!audioRef.current || audioRef.current.paused || audioRef.current.ended) return;
      setTime(audioRef.current.currentTime);
      frameRef.current = requestAnimationFrame(tick);
    };
    frameRef.current = requestAnimationFrame(tick);
  }

  async function importFile(file?: File) {
    if (!file) return;
    try {
      const text = await file.text();
      const extension = file.name.split(".").pop()?.toLowerCase();
      const parsed = extension === "ttml" ? parseTtml(text) : extension === "vtt" ? parseVtt(text) :
        extension === "lrc" ? parseLrc(text) : null;
      if (!parsed || !parsed.lines.length) throw new Error("Formato não reconhecido ou arquivo sem letras sincronizadas.");
      setDocument(parsed);
      setTime(parsed.lines[0].startTime);
      setMessage(`${parsed.lines.length} linhas carregadas de ${file.name}.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível importar o arquivo.");
    }
  }

  return <section className="studio-page lyrics-studio">
    <header className="studio-heading"><div><span className="section-overline">VISUALIZAÇÃO DE LETRAS</span><h1>Lyrics Studio</h1>
      <p>Prévia local de letras. O Sonnet usa o renderizador original do Folia, sob AGPL-3.0.</p></div>
      <div className="lyrics-import-actions"><label className="lyrics-import">Importar letras<input type="file" accept=".lrc,.vtt,.ttml" onChange={(event) => void importFile(event.target.files?.[0])} /></label><label className="lyrics-import">Importar áudio<input type="file" accept="audio/*" onChange={(event) => importAudio(event.target.files?.[0])} /></label></div>
    </header>
    <div className="lyrics-mode-picker" role="group" aria-label="Estilo visual">
      {lyricVisualizerModes.map((item) => <button key={item.id} aria-pressed={mode === item.id}
        title={item.description} onClick={() => setMode(item.id)}>{item.label}</button>)}
      <button aria-pressed={mode === "sonnet"} onClick={() => setMode("sonnet")}>Sonnet (Folia)</button>
    </div>
    <div className="lyrics-preview-frame">
      {mode === "sonnet" ? <SonnetPreview document={document} time={time} /> : <LyricsVisualizer document={document} time={time} settings={settings}
        currentLineIndex={playbackMode === "manual" && currentLineIndex >= 0 ? currentLineIndex : undefined} />}
    </div>
    {audioUrl && <div className="lyrics-audio-controls"><div className="studio-actions"><button aria-pressed={playbackMode === "manual"} onClick={() => { setPlaybackMode("manual"); cancelAnimationFrame(frameRef.current); audioRef.current?.pause(); }}>Avanço manual</button><button aria-pressed={playbackMode === "audio"} onClick={() => setPlaybackMode("audio")}>Sincronizar com áudio</button></div><audio ref={audioRef} className="lyrics-audio" src={audioUrl} controls onPlay={() => { if (playbackMode === "audio") syncAudioFrame(); }} onPause={() => cancelAnimationFrame(frameRef.current)} onEnded={() => cancelAnimationFrame(frameRef.current)} /></div>}
    {playbackMode === "manual" && <div className="studio-actions lyrics-manual-transport"><button disabled={currentLineIndex <= 0} onClick={() => stepLine(-1)}>Verso anterior</button><span>{Math.max(0, currentLineIndex + 1)} / {document.lines.length}</span><button disabled={currentLineIndex >= document.lines.length - 1} onClick={() => stepLine(1)}>Próximo verso</button></div>}
    {mode === "sonnet" && playbackMode === "manual" && <label className="lyrics-transport">
      Linha da letra
      <select value={currentLineIndex} onChange={(event) => {
        const line = document.lines[Number(event.target.value)];
        if (line) setTime(line.startTime);
      }}>
        <option value={-1} disabled>Selecione uma linha</option>
        {document.lines.map((line, index) => <option key={line.id} value={index}>{index + 1}. {line.text}</option>)}
      </select>
    </label>}
    <div className="lyrics-transport">
      <label>Tempo <input type="range" min={0} max={Math.max(1, document.duration)} step={0.01} value={Math.min(time, document.duration)}
        onChange={(event) => setTime(Number(event.target.value))} /></label>
      <output>{time.toFixed(2)}s / {document.duration.toFixed(2)}s</output>
    </div>
    <p className="lyrics-status" role="status">{message}</p>
    <LyricsLiveControls document={document} index={currentLineIndex} canStart={mode === "sonnet" && playbackMode === "manual"} />
    <p className="lyrics-note">Letras em LRC, Enhanced LRC, WebVTT e TTML. A projeção Sonnet usa avanço manual.</p>
  </section>;
}
