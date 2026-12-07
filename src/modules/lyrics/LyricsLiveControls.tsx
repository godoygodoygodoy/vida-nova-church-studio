import { useState } from "react";
import type { LyricDocument } from "./types";
import { useLyricsSession } from "./useLyricsSession";

export function LyricsLiveControls({ document, index, canStart }: {
  document: LyricDocument; index: number; canStart: boolean;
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
  return <div className="studio-actions lyrics-manual-transport" aria-label="Projeção Sonnet">
    <button disabled={!canStart || !document.lines.length} onClick={() => void run(() => api.start(document, Math.max(0, index)))}>
      Projetar Sonnet
    </button>
    {session && <>
      <button disabled={session.index === 0} onClick={() => void run(() => api.command("previous"))}>Voltar no telão</button>
      <button disabled={session.index >= lines.length - 1} onClick={() => void run(() => api.command("next"))}>Avançar no telão</button>
      <select aria-label="Linha no telão" value={session.index} onChange={(event) => {
        const next = Number(event.target.value);
        void run(() => api.jump(next));
      }}>{lines.map((line, position) => <option key={line.id} value={position}>{position + 1}. {line.text}</option>)}</select>
      <button onClick={() => void run(() => api.command(session.paused ? "resume" : "pause"))}>{session.paused ? "Retomar" : "Pausar"}</button>
      <button onClick={() => void run(() => api.command("stop"))}>Encerrar projeção</button>
    </>}
    {error && <span role="alert">Não foi possível executar o comando Sonnet.</span>}
  </div>;
}
