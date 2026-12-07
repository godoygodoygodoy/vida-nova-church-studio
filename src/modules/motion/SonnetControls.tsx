import { useEffect, useState } from "react";
import type { SonnetTuning } from "../../shared/ipc/lyrics";

const defaults: SonnetTuning = {
  cameraIntensity: 1, typographyMotion: 1, mgDensity: 1, enableTransitions: true,
};
const sliders = [
  ["cameraIntensity", "Movimento da câmera"],
  ["typographyMotion", "Movimento da tipografia"],
  ["mgDensity", "Densidade dos elementos gráficos"],
] as const;

export function SonnetControls({ onChange }: { onChange: (tuning?: SonnetTuning) => void }) {
  const api = window.studio?.lyrics;
  const [draft, setDraft] = useState(defaults);
  const [busy, setBusy] = useState(!!api);
  const [status, setStatus] = useState("");
  useEffect(() => {
    let active = true;
    void api?.getSonnetTuning().then((result) => {
      if (!active) return;
      if (!result.ok) { setStatus("Falha ao carregar os ajustes do Sonnet."); return; }
      setDraft(result.value ?? defaults);
      onChange(result.value ?? undefined);
    }).catch(() => { if (active) setStatus("Falha ao carregar os ajustes do Sonnet."); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [api, onChange]);

  async function save(tuning: SonnetTuning | null) {
    if (!api) return;
    setBusy(true);
    try {
      const result = await api.saveSonnetTuning(tuning);
      if (!result.ok) throw new Error();
      setDraft(result.value ?? defaults);
      onChange(result.value ?? undefined);
      setStatus(tuning ? "Ajustes aplicados e salvos." : "Padrão original restaurado.");
    } catch { setStatus("Falha ao salvar os ajustes do Sonnet."); }
    finally { setBusy(false); }
  }
  function edit(next: SonnetTuning) {
    setDraft(next);
    onChange(next);
    setStatus("");
  }

  return <fieldset className="sonnet-tuning" disabled={busy || !api}>
    <legend>Ajustes do Sonnet</legend>
    {sliders.map(([property, label]) => <label key={property}>
      <span>{label}</span><output>{draft[property].toFixed(1)}</output>
      <input type="range" min={0} max={2} step={0.1} value={draft[property]}
        onChange={(event) => edit({ ...draft, [property]: Number(event.target.value) })} />
    </label>)}
    <label className="sonnet-tuning-toggle"><input type="checkbox" checked={draft.enableTransitions}
      onChange={(event) => edit({ ...draft, enableTransitions: event.target.checked })} /> Transições entre cenas</label>
    <div className="studio-actions">
      <button className="studio-action-primary" onClick={() => void save(draft)}>Aplicar e salvar</button>
      <button onClick={() => void save(null)}>Restaurar padrão</button>
    </div>
    <p role="status">{status}</p>
  </fieldset>;
}
