import { StudioSelect } from "../../components/OptionPicker";
import { Hint } from "../../components/Hint";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SonnetPreview } from "./SonnetPreview";
import { LyricsLiveControls } from "./LyricsLiveControls";
import { SonnetControls } from "../motion/SonnetControls";
import { LumiereControls } from "../motion/LumiereControls";
import { LumierePreview } from "./LumierePreview";
import { TemperaControls } from "../motion/TemperaControls";
import { TemperaPreview } from "./TemperaPreview";
import { StillPreview } from "./StillPreview";
import { StillControls } from "../motion/StillControls";
import { ClassicControls } from "../motion/ClassicControls";
import { TiltControls } from "../motion/TiltControls";
import { LatentPreview } from "./LatentPreview";
import { ProjectionPaletteControls } from "../motion/ProjectionPaletteControls";
import { ProjectionColorsContext } from "./projectionColors";
import type { ProjectionColors } from "../../shared/ipc/lyrics";
import type { ClassicTuning, LumiereTuning, OriginalVisualizer, SonnetTuning, StillTuning, TemperaTuning, TiltTuning } from "../../shared/ipc/lyrics";
import { parseLrc } from "./parser";
import { importLyricFile, lyricExtensions } from "./import-lyrics";
import { defaultLyricVisualizerSettings, lyricVisualizerModes, LyricsVisualizer } from "./visualizers";
import type { LyricDocument, LyricVisualizerMode } from "./types";

const demoLyrics = `[ti:Uma nova canção]
[ar:VNCS Demo]
[00:00.00]Quando a noite chegar
[00:04.00]Tua luz vai me guiar
[00:08.00]E em cada novo amanhecer
[00:12.00]Tua graça vou viver`;

export function LyricsStudioPage({ motion = false }: { motion?: boolean }) {
  const [document, setDocument] = useState<LyricDocument>(() => parseLrc(demoLyrics));
  const [mode, setMode] = useState<LyricVisualizerMode | "sonnet">(motion ? "sonnet" : "luminous");
  const [tuning, setTuning] = useState<SonnetTuning>();
  const [visualizer, setVisualizer] = useState<OriginalVisualizer>("sonnet");
  const [projectionColors, setProjectionColors] = useState<Partial<Record<OriginalVisualizer, ProjectionColors>>>({});
  const previewColors = useCallback((style: OriginalVisualizer, colors?: ProjectionColors) =>
    setProjectionColors((current) => ({ ...current, [style]: colors })), []);
  const [lumiereTuning, setLumiereTuning] = useState<LumiereTuning>();
  const [temperaTuning, setTemperaTuning] = useState<TemperaTuning>();
  const [stillTuning, setStillTuning] = useState<StillTuning>();
  const [classicTuning, setClassicTuning] = useState<ClassicTuning>();
  const [tiltTuning, setTiltTuning] = useState<TiltTuning>();
  const [time, setTime] = useState(2);
  const [playbackMode, setPlaybackMode] = useState<"manual" | "audio">("manual");
  const [message, setMessage] = useState("Prévia de demonstração. Importe um arquivo de letras sincronizadas para testar.");
  const [audioUrl, setAudioUrl] = useState<string>();
  const [group, setGroup] = useState<2 | 4>(2);
  const [pending, setPending] = useState<LyricDocument>();
  const [archive, setArchive] = useState<File[]>([]);
  const [entries, setEntries] = useState<number[]>([]);
  const audioRef = useRef<HTMLAudioElement>(null);
  const frameRef = useRef<number>(0);
  useEffect(() => () => { if (audioUrl) URL.revokeObjectURL(audioUrl); }, [audioUrl]);
  useEffect(() => () => cancelAnimationFrame(frameRef.current), []);
  useEffect(() => {
    if (motion || mode !== "sonnet") return;
    let active = true;
    void window.studio?.lyrics.getSonnetTuning().then((result) => {
      if (active && result.ok) setTuning(result.value ?? undefined);
    }).catch(console.error);
    return () => { active = false; };
  }, [mode, motion]);
  useEffect(() => {
    if (motion || mode !== "sonnet") return;
    let active = true;
    void window.studio?.lyrics.getProjectionPalette("sonnet").then((result) => {
      if (active && result.ok) previewColors("sonnet", result.value.active ?? undefined);
    }).catch(console.error);
    return () => { active = false; };
  }, [mode, motion, previewColors]);
  const settings = useMemo(() => ({ ...defaultLyricVisualizerSettings, mode: mode === "sonnet" ? defaultLyricVisualizerSettings.mode : mode }), [mode]);
  const currentLineIndex = document.lines.reduce((active, line, index) => line.startTime <= time ? index : active, -1);

  function stepLine(delta: -1 | 1) {
    cancelAnimationFrame(frameRef.current);
    const next = Math.max(0, Math.min(document.lines.length - 1, currentLineIndex + delta));
    const line = document.lines[next];
    if (line) setTime(line.startTime);
  }

  function replayCue() {
    cancelAnimationFrame(frameRef.current);
    const index = Math.max(0, currentLineIndex);
    const line = document.lines[index];
    if (!line) return;
    const next = document.lines[index + 1];
    const limit = Math.max(line.startTime, Math.min(line.endTime, (next?.startTime ?? Infinity) - 0.001));
    const anchor = performance.now();
    const tick = (now: number) => {
      const position = Math.min(limit, line.startTime + (now - anchor) / 1000);
      setTime(position);
      if (position < limit) frameRef.current = requestAnimationFrame(tick);
    };
    setTime(line.startTime);
    frameRef.current = requestAnimationFrame(tick);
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
      setPending(undefined);
      setArchive([]);
      setEntries([]);
      if (file.name.toLowerCase().endsWith(".zip")) {
        if (file.size > 8 * 1024 * 1024) throw new Error("O ZIP excede 8 MB.");
        const result = await window.studio?.lyrics.archive(new Uint8Array(await file.arrayBuffer()));
        if (!result?.ok) throw new Error(result?.message ?? "Importação ZIP indisponível.");
        if (!result.files.length) throw new Error("O ZIP não contém arquivos de letra compatíveis.");
        setArchive(result.files.map(({ name, bytes }) => new File([bytes], name)));
        return;
      }
      const parsed = await importLyricFile(file, group);
      setPending(parsed);
      setMessage(`${parsed.lines.length} trechos carregados de ${file.name}.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível importar o arquivo.");
    }
  }

  return <section className="studio-page lyrics-studio">
    <header className="studio-heading"><div><span className="section-overline">VISUALIZAÇÃO DE LETRAS</span><h1>{motion ? "Motion Studio" : "Lyrics Studio"}</h1>
      <p>{motion ? "Renderizadores originais do Folia · AGPL-3.0" : "Prévia local de letras. O Sonnet usa o renderizador original do Folia, sob AGPL-3.0."}</p></div>
      <div className="lyrics-import-actions"><label className="lyrics-import">Importar letras<input type="file" accept={[...lyricExtensions, ".zip"].join(",")} onChange={(event) => { void importFile(event.target.files?.[0]); event.target.value = ""; }} /></label><label className="lyrics-import">Importar áudio<input type="file" accept="audio/*" onChange={(event) => importAudio(event.target.files?.[0])} /></label></div>
    </header>
    <StudioSelect label="Linhas por trecho em texto sem marcação" value={group} onChange={(value) => setGroup(value === "4" ? 4 : 2)}><option>2</option><option>4</option></StudioSelect>
    {!!archive.length && <section className="lyrics-import-preview" aria-label="Arquivos no ZIP">
      <div role="region" aria-label="Entradas compatíveis" tabIndex={0}>
        {archive.map((file, index) => <label key={index}>
          <input type="checkbox" checked={entries.includes(index)} onChange={(event) =>
            setEntries((current) => event.target.checked ? [...current, index] : current.filter((item) => item !== index))} />
          {file.name}
        </label>)}
      </div>
      <button disabled={!entries.length} onClick={async () => {
        try {
          const documents = await Promise.all(archive.filter((_, index) => entries.includes(index)).map((file) => importLyricFile(file, group)));
          const combined = documents.reduce<LyricDocument>((current, next) => {
            const offset = current.duration;
            const shift = <T extends { startTime: number; endTime: number },>(item: T) =>
              ({ ...item, startTime: item.startTime + offset, endTime: item.endTime + offset });
            const lines = next.lines.map((line, index) => ({
              ...shift(line), id: `archive-${current.lines.length + index}`,
              words: line.words.map((word) => ({ ...shift(word), syllables: word.syllables?.map(shift) })),
            }));
            return { ...current, duration: offset + next.duration, lines: [...current.lines, ...lines] };
          }, { ...documents[0], duration: 0, lines: [] });
          setPending(documents.length === 1 ? documents[0] : combined);
          setArchive([]);
        } catch (error) {
          setMessage(error instanceof Error ? error.message : "Não foi possível ler as letras selecionadas.");
        }
      }}>Pré-visualizar seleção</button>
    </section>}
    {pending && <section className="lyrics-import-preview" aria-label="Prévia da importação">
      <p>{pending.lines.length} trechos</p>
      <div role="region" aria-label="Letra importada" tabIndex={0}>{pending.lines.map((line) => <p key={line.id}>{line.text}</p>)}</div>
      <button onClick={() => { setDocument(pending); setTime(pending.lines[0].startTime); setPending(undefined); }}>Aplicar letra</button>
      <button onClick={() => setPending(undefined)}>Cancelar importação</button>
    </section>}
    {!motion && <div className="lyrics-mode-picker" role="group" aria-label="Estilo visual">
      {lyricVisualizerModes.map((item) => <Hint key={item.id} text={item.description}>
        {(id) => <button aria-describedby={id} aria-pressed={mode === item.id} onClick={() => setMode(item.id)}>{item.label}</button>}
      </Hint>)}
      <button aria-pressed={mode === "sonnet"} onClick={() => setMode("sonnet")}>Sonnet (Folia)</button>
    </div>}
    {motion && <>
      <div className="lyrics-mode-picker" role="group" aria-label="Renderizador original">
        <button aria-pressed={visualizer === "sonnet"} onClick={() => setVisualizer("sonnet")}>Sonnet</button>
        <button aria-pressed={visualizer === "lumiere"} onClick={() => setVisualizer("lumiere")}>Lumiere</button>
        <button aria-pressed={visualizer === "tempera"} onClick={() => setVisualizer("tempera")}>Tempera</button>
        <button aria-pressed={visualizer === "still"} onClick={() => setVisualizer("still")}>Still</button>
        <button aria-pressed={visualizer === "classic"} onClick={() => setVisualizer("classic")}>Classic</button>
        <button aria-pressed={visualizer === "tilt"} onClick={() => setVisualizer("tilt")}>Tilt</button>
      </div>
      {visualizer === "sonnet" && <SonnetControls onChange={setTuning} />}
      {visualizer === "lumiere" && <LumiereControls onChange={setLumiereTuning} />}
      {visualizer === "tempera" && <TemperaControls onChange={setTemperaTuning} />}
      {visualizer === "still" && <StillControls onChange={setStillTuning} hasTranslation={document.lines.some((line) => !!line.translation)} />}
      {visualizer === "classic" && <ClassicControls onChange={setClassicTuning} />}
      {visualizer === "tilt" && <TiltControls onChange={setTiltTuning} />}
      <ProjectionPaletteControls key={visualizer} style={visualizer} onPreview={previewColors} />
    </>}
    {motion && visualizer !== "still" && playbackMode === "manual" && <button onClick={replayCue}>Reproduzir trecho na prévia</button>}
    <div className="lyrics-preview-frame">
      <ProjectionColorsContext.Provider value={projectionColors[visualizer]}>
      {motion && visualizer === "tilt" ? <LatentPreview style="tilt" document={document} index={currentLineIndex} time={time} paused={false} tuning={tiltTuning} />
        : motion && visualizer === "classic" ? <LatentPreview style="classic" document={document} index={currentLineIndex} time={time} paused={false} tuning={classicTuning} />
        : motion && visualizer === "still" ? <StillPreview document={document} index={currentLineIndex} tuning={stillTuning} />
        : motion && visualizer === "tempera" ? <TemperaPreview document={document} time={time} tuning={temperaTuning} />
        : motion && visualizer === "lumiere" ? <LumierePreview document={document} time={time} tuning={lumiereTuning} />
        : mode === "sonnet" ? <SonnetPreview document={document} time={time} tuning={tuning} /> : <LyricsVisualizer document={document} time={time} settings={settings}
        currentLineIndex={playbackMode === "manual" && currentLineIndex >= 0 ? currentLineIndex : undefined} />}
      </ProjectionColorsContext.Provider>
    </div>
    {audioUrl && <div className="lyrics-audio-controls"><div className="studio-actions"><button aria-pressed={playbackMode === "manual"} onClick={() => { setPlaybackMode("manual"); cancelAnimationFrame(frameRef.current); audioRef.current?.pause(); }}>Avanço manual</button><button aria-pressed={playbackMode === "audio"} onClick={() => setPlaybackMode("audio")}>Sincronizar com áudio</button></div><audio ref={audioRef} className="lyrics-audio" src={audioUrl} controls onPlay={() => { if (playbackMode === "audio") syncAudioFrame(); }} onPause={() => cancelAnimationFrame(frameRef.current)} onEnded={() => cancelAnimationFrame(frameRef.current)} /></div>}
    {playbackMode === "manual" && <div className="studio-actions lyrics-manual-transport"><button disabled={currentLineIndex <= 0} onClick={() => stepLine(-1)}>Verso anterior</button><span>{Math.max(0, currentLineIndex + 1)} / {document.lines.length}</span><button disabled={currentLineIndex >= document.lines.length - 1} onClick={() => stepLine(1)}>Próximo verso</button></div>}
    {mode === "sonnet" && playbackMode === "manual" && <div className="lyrics-transport">
      <StudioSelect label="Linha da letra" value={currentLineIndex} onChange={(value) => {
        const line = document.lines[Number(value)];
        if (line) setTime(line.startTime);
      }}>
        <option value={-1} disabled>Selecione uma linha</option>
        {document.lines.map((line, index) => <option key={line.id} value={index}>{index + 1}. {line.text}</option>)}
      </StudioSelect>
    </div>}
    <div className="lyrics-transport">
      <label>Tempo <input type="range" min={0} max={Math.max(1, document.duration)} step={0.01} value={Math.min(time, document.duration)}
        onChange={(event) => setTime(Number(event.target.value))} /></label>
      <output>{time.toFixed(2)}s / {document.duration.toFixed(2)}s</output>
    </div>
    <p className="lyrics-status" role="status">{message}</p>
    <LyricsLiveControls document={document} index={currentLineIndex} visualizer={visualizer} canStart={mode === "sonnet" && playbackMode === "manual"} />
    <p className="lyrics-note">Importe texto, legendas, letras sincronizadas ou um ZIP. A projeção usa avanço manual.</p>
  </section>;
}
