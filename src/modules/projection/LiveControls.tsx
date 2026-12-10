import { StudioSelect } from "../../components/OptionPicker";
import { useEffect, useState } from "react";
import type { LiveCommand, ProjectionState } from "../../shared/ipc/projection";
import type { PresentationResult } from "../../shared/ipc/presentations";
import { SlidePreview } from "../presentations/SlidePreview";
import { useProjection } from "./LiveOutput";

export function LiveControls() {
  const api = window.studio?.projection;
  const state = useProjection(api);
  const [error, setError] = useState("");

  async function run(operation?: Promise<PresentationResult<ProjectionState>>) {
    try {
      if (!(await operation)?.ok) throw new Error();
      setError("");
    } catch {
      setError("Não foi possível aplicar o comando de projeção.");
    }
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (!state?.current || event.repeat || event.altKey || event.ctrlKey || event.metaKey ||
          (event.target instanceof HTMLElement && event.target.closest("input, textarea, select, button, [contenteditable]"))) return;
      const keys: [string, LiveCommand][] = [
        [state.shortcuts.next, "next"], [state.shortcuts.previous, "previous"],
        [state.shortcuts.stop, "stop"], [state.shortcuts.black, "black"],
        [state.shortcuts.togglePause, state.paused ? "resume" : "pause"],
      ];
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      const action = keys.find(([candidate]) => candidate === key)?.[1];
      if (!action) return;
      event.preventDefault();
      void run(api?.command(action));
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [api, state]);

  if (!state?.current && !error) return null;
  return <section className="studio-page live-controls" aria-label="Operação ao vivo">
    <header className="studio-heading"><h2>{state?.title || "Projeção"}</h2>
      <span>Telão {state?.outputs.includes("screen") ? "aberto" : "fechado"} · Retorno {state?.outputs.includes("stage") ? "aberto" : "fechado"}</span>
    </header>
    {state?.current && <>
      <div className="live-thumbnails">
        <div><span>Atual · {state.index + 1}/{state.count}</span><SlidePreview slide={state.current} thumbnail /></div>
        {state.next && <div><span>Próximo</span><SlidePreview slide={state.next} thumbnail /></div>}
      </div>
      <div className="studio-actions">
        <button disabled={state.index === 0} onClick={() => void run(api?.command("previous"))}>Voltar</button>
        <button disabled={!state.next} onClick={() => void run(api?.command("next"))}>Avançar</button>
        <button onClick={() => void run(api?.command(state.paused ? "resume" : "pause"))}>{state.paused ? "Retomar" : "Pausar"}</button>
        <button aria-pressed={state.black} onClick={() => void run(api?.command("black"))}>Tela preta</button>
        <button onClick={() => void run(api?.command("stop"))}>Encerrar</button>
        <button onClick={() => void run(api?.show("screen"))}>Abrir telão</button>
        <button onClick={() => void run(api?.show("stage"))}>Abrir retorno</button>
      </div>
      <StudioSelect label="Ir para slide" value={state.index} onChange={(value) => void run(api?.jump(Number(value)))}>
        {Array.from({ length: state.count }, (_, position) => <option key={position} value={position}>{position + 1}</option>)}
      </StudioSelect>
      {!!state.sections.length && <div className="studio-actions">
        {state.sections.map((section) => <button key={section.index}
          onClick={() => void run(api?.jump(section.index))}>{section.name}</button>)}
      </div>}
    </>}
    {error && <p role="alert">{error}</p>}
  </section>;
}
