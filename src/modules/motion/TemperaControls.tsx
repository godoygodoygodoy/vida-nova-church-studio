import { useEffect, useState } from "react";
import type { TemperaTuning } from "../../shared/ipc/lyrics";

const defaults: TemperaTuning = {
  cameraIntensity: 1, glyphMotion: 1, showCornerMarks: true, enableTransitions: true,
};
const sliders = [
  ["cameraIntensity", "Movimento da câmera"],
  ["glyphMotion", "Movimento dos caracteres"],
] as const;

export function TemperaControls({ onChange }: { onChange: (tuning?: TemperaTuning) => void }) {
  const api = window.studio?.lyrics;
  const [draft, setDraft] = useState(defaults);
  const [busy, setBusy] = useState(!!api);
  const [status, setStatus] = useState("");
  useEffect(() => {
    let active = true;
    void api?.getTemperaTuning().then((result) => {
      if (!active) return;
      if (!result.ok) { setStatus("Falha ao carregar os ajustes do Tempera."); return; }
      setDraft(result.value ?? defaults);
      onChange(result.value ?? undefined);
    }).catch(() => { if (active) setStatus("Falha ao carregar os ajustes do Tempera."); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [api, onChange]);

  async function save(tuning: TemperaTuning | null) {
    if (!api) return;
    setBusy(true);
    try {
      const result = await api.saveTemperaTuning(tuning);
      if (!result.ok) throw new Error();
      setDraft(result.value ?? defaults);
      onChange(result.value ?? undefined);
      setStatus(tuning ? "Ajustes aplicados e salvos." : "Padrão original restaurado.");
    } catch { setStatus("Falha ao salvar os ajustes do Tempera."); }
    finally { setBusy(false); }
  }
  function edit(next: TemperaTuning) {
    setDraft(next);
    onChange(next);
    setStatus("");
  }

  return <fieldset className="sonnet-tuning" disabled={busy || !api}>
    <legend>Ajustes do Tempera</legend>
    {sliders.map(([property, label]) => <label key={property}>
      <span>{label}</span><output>{draft[property].toFixed(1)}</output>
      <input type="range" min={0} max={2} step={0.1} value={draft[property]}
        onChange={(event) => edit({ ...draft, [property]: Number(event.target.value) })} />
    </label>)}
    <label className="sonnet-tuning-toggle"><input type="checkbox" checked={draft.enableTransitions}
      onChange={(event) => edit({ ...draft, enableTransitions: event.target.checked })} /> Transições entre cenas</label>
    <label className="sonnet-tuning-toggle"><input type="checkbox" checked={draft.showCornerMarks}
      onChange={(event) => edit({ ...draft, showCornerMarks: event.target.checked })} /> Marcas nos cantos</label>
    <div className="studio-actions">
      <button className="studio-action-primary" onClick={() => void save(draft)}>Aplicar e salvar</button>
      <button onClick={() => void save(null)}>Restaurar padrão</button>
    </div>
    <p role="status">{status}</p>
  </fieldset>;
}
