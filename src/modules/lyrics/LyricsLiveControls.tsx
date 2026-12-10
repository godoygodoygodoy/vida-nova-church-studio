import { StudioSelect } from "../../components/OptionPicker";
import { useState } from "react";
import type { LyricDocument } from "./types";
import type { OriginalVisualizer } from "../../shared/ipc/lyrics";
import { useLyricsSession } from "./useLyricsSession";

export function LyricsLiveControls({ document, index, canStart, visualizer = "sonnet" }: {
  document: LyricDocument; index: number; canStart: boolean; visualizer?: OriginalVisualizer;
}) {
  const api = window.studio?.lyrics;
  const session = useLyricsSession(api);
  const [error, setError] = useState(false);
  if (!api) return null;
  async function run(operation: () => Promise<{ ok: boolean }>) {
    try { setError(!(await operation()).ok); }
    catch { setError(true); }
  }
  const lines = session?.document.lines ?? [];
  const labels = { sonnet: "Sonnet", lumiere: "Lumiere", tempera: "Tempera", still: "Still", classic: "Classic", tilt: "Tilt" };
  const label = labels[visualizer];
  return <div className="studio-actions lyrics-manual-transport" aria-label="Projeção de letras">
    <button disabled={!canStart || !document.lines.length} onClick={() => void run(() => api.start(document, Math.max(0, index), visualizer))}>
      Projetar {label}
    </button>
    {session && <>
      {canStart && session.visualizer !== visualizer && <button onClick={() => void run(() => api.switchVisualizer(visualizer))}>
        Usar {label} na sessão ativa
      </button>}
      <button disabled={session.index === 0} onClick={() => void run(() => api.command("previous"))}>Voltar no telão</button>
      <button disabled={session.index >= lines.length - 1} onClick={() => void run(() => api.command("next"))}>Avançar no telão</button>
      <StudioSelect label="Linha no telão" value={session.index} onChange={(value) => {
        const next = Number(value);
        void run(() => api.jump(next));
      }}>{lines.map((line, position) => <option key={line.id} value={position}>{position + 1}. {line.text}</option>)}</StudioSelect>
      <button onClick={() => void run(() => api.command(session.paused ? "resume" : "pause"))}>{session.paused ? "Retomar" : "Pausar"}</button>
      <button onClick={() => void run(() => api.command("stop"))}>Encerrar projeção</button>
    </>}
    {error && <span role="alert">Não foi possível executar o comando de projeção.</span>}
  </div>;
}
