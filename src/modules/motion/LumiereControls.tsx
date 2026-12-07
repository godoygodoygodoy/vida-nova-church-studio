import { useEffect, useState } from "react";
import type { LumiereTuning } from "../../shared/ipc/lyrics";

const defaults: LumiereTuning = {
  lightIntensity: 1, fogDensity: 1, darkField: 0.75,
};
const sliders = [
  ["lightIntensity", "Intensidade da luz", 0.3, 2],
  ["fogDensity", "Densidade da neblina", 0, 2],
  ["darkField", "Escurecimento do fundo", 0, 1],
] as const;

export function LumiereControls({ onChange }: { onChange: (tuning?: LumiereTuning) => void }) {
  const api = window.studio?.lyrics;
  const [draft, setDraft] = useState(defaults);
  const [busy, setBusy] = useState(!!api);
  const [status, setStatus] = useState("");
  useEffect(() => {
    let active = true;
    void api?.getLumiereTuning().then((result) => {
      if (!active) return;
      if (!result.ok) { setStatus("Falha ao carregar os ajustes do Lumiere."); return; }
      setDraft(result.value ?? defaults);
      onChange(result.value ?? undefined);
    }).catch(() => { if (active) setStatus("Falha ao carregar os ajustes do Lumiere."); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [api, onChange]);

  async function save(tuning: LumiereTuning | null) {
    if (!api) return;
    setBusy(true);
    try {
      const result = await api.saveLumiereTuning(tuning);
      if (!result.ok) throw new Error();
      setDraft(result.value ?? defaults);
      onChange(result.value ?? undefined);
      setStatus(tuning ? "Ajustes aplicados e salvos." : "Padrão original restaurado.");
    } catch { setStatus("Falha ao salvar os ajustes do Lumiere."); }
    finally { setBusy(false); }
  }
  function edit(next: LumiereTuning) {
    setDraft(next);
    onChange(next);
    setStatus("");
  }

  return <fieldset className="sonnet-tuning" disabled={busy || !api}>
    <legend>Ajustes do Lumiere</legend>
    {sliders.map(([property, label, min, max]) => <label key={property}>
      <span>{label}</span><output>{draft[property].toFixed(2)}</output>
      <input type="range" min={min} max={max} step={0.05} value={draft[property]}
        onChange={(event) => edit({ ...draft, [property]: Number(event.target.value) })} />
    </label>)}
    <div className="studio-actions">
      <button className="studio-action-primary" onClick={() => void save(draft)}>Aplicar e salvar</button>
      <button onClick={() => void save(null)}>Restaurar padrão</button>
    </div>
    <p role="status">{status}</p>
  </fieldset>;
}
