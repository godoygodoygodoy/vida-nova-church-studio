import { useEffect, useState } from "react";
import type { ClassicTuning } from "../../shared/ipc/lyrics";

const defaults: ClassicTuning = {
  breathingFloatMultiplier: 1, wordSpacing: 0.7, enableWordRotation: true,
};
const sliders = [
  ["breathingFloatMultiplier", "Intensidade da flutuação"],
  ["wordSpacing", "Espaçamento das palavras"],
] as const;

export function ClassicControls({ onChange }: { onChange: (tuning?: ClassicTuning) => void }) {
  const api = window.studio?.lyrics;
  const [draft, setDraft] = useState(defaults);
  const [busy, setBusy] = useState(!!api);
  const [status, setStatus] = useState("");
  useEffect(() => {
    let active = true;
    void api?.getClassicTuning().then((result) => {
      if (!active) return;
      if (!result.ok) { setStatus("Falha ao carregar os ajustes do Classic."); return; }
      setDraft(result.value ?? defaults);
      onChange(result.value ?? undefined);
    }).catch(() => { if (active) setStatus("Falha ao carregar os ajustes do Classic."); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [api, onChange]);

  async function save(tuning: ClassicTuning | null) {
    if (!api) return;
    setBusy(true);
    try {
      const result = await api.saveClassicTuning(tuning);
      if (!result.ok) throw new Error();
      setDraft(result.value ?? defaults);
      onChange(result.value ?? undefined);
      setStatus(tuning ? "Ajustes aplicados e salvos." : "Padrão original restaurado.");
    } catch { setStatus("Falha ao salvar os ajustes do Classic."); }
    finally { setBusy(false); }
  }
  function edit(next: ClassicTuning) {
    setDraft(next);
    onChange(next);
    setStatus("");
  }

  return <fieldset className="sonnet-tuning" disabled={busy || !api}>
    <legend>Ajustes do Classic</legend>
    {sliders.map(([property, label]) => <label key={property}>
      <span>{label}</span><output>{draft[property].toFixed(1)}</output>
      <input type="range" min={0} max={2} step={0.1} value={draft[property]}
        onChange={(event) => edit({ ...draft, [property]: Number(event.target.value) })} />
    </label>)}
    <label className="sonnet-tuning-toggle"><input type="checkbox" checked={draft.enableWordRotation}
      onChange={(event) => edit({ ...draft, enableWordRotation: event.target.checked })} /> Rotação das palavras</label>
    <div className="studio-actions">
      <button className="studio-action-primary" onClick={() => void save(draft)}>Aplicar e salvar</button>
      <button onClick={() => void save(null)}>Restaurar padrão</button>
    </div>
    <p role="status">{status}</p>
  </fieldset>;
}
