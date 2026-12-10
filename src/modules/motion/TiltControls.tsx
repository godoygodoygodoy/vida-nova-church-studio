import { useEffect, useState } from "react";
import { OptionPicker } from "../../components/OptionPicker";
import type { TiltTuning } from "../../shared/ipc/lyrics";

const defaults: TiltTuning = {
  splitProbability: 0.75, tiltStyleProbability: 0.35, colorScheme: "default",
};
const sliders = [
  ["splitProbability", "Probabilidade de dividir a linha"],
  ["tiltStyleProbability", "Probabilidade do estilo inclinado"],
] as const;
const palettes: Record<TiltTuning["colorScheme"], string> = {
  default: "Original", swap: "Invertida", accentAll: "Cor de destaque", primaryAll: "Cor principal",
};

export function TiltControls({ onChange }: { onChange: (tuning?: TiltTuning) => void }) {
  const api = window.studio?.lyrics;
  const [draft, setDraft] = useState(defaults);
  const [busy, setBusy] = useState(!!api);
  const [status, setStatus] = useState("");
  useEffect(() => {
    let active = true;
    void api?.getTiltTuning().then((result) => {
      if (!active) return;
      if (!result.ok) { setStatus("Falha ao carregar os ajustes do Tilt."); return; }
      setDraft(result.value ?? defaults);
      onChange(result.value ?? undefined);
    }).catch(() => { if (active) setStatus("Falha ao carregar os ajustes do Tilt."); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [api, onChange]);

  async function save(tuning: TiltTuning | null) {
    if (!api) return;
    setBusy(true);
    try {
      const result = await api.saveTiltTuning(tuning);
      if (!result.ok) throw new Error();
      setDraft(result.value ?? defaults);
      onChange(result.value ?? undefined);
      setStatus(tuning ? "Ajustes aplicados e salvos." : "Padrão original restaurado.");
    } catch { setStatus("Falha ao salvar os ajustes do Tilt."); }
    finally { setBusy(false); }
  }
  function edit(next: TiltTuning) {
    setDraft(next);
    onChange(next);
    setStatus("");
  }

  return <fieldset className="sonnet-tuning" disabled={busy || !api}>
    <legend>Ajustes do Tilt</legend>
    {sliders.map(([property, label]) => <label key={property}>
      <span>{label}</span><output>{draft[property].toFixed(2)}</output>
      <input type="range" min={0} max={1} step={0.05} value={draft[property]}
        onChange={(event) => edit({ ...draft, [property]: Number(event.target.value) })} />
    </label>)}
    <OptionPicker label="Paleta da projeção" value={draft.colorScheme}
      options={Object.entries(palettes).map(([value, label]) => ({ value, label }))}
      onChange={(value) => edit({ ...draft, colorScheme: value as TiltTuning["colorScheme"] })} />
    <div className="studio-actions">
      <button className="studio-action-primary" onClick={() => void save(draft)}>Aplicar e salvar</button>
      <button onClick={() => void save(null)}>Restaurar padrão</button>
    </div>
    <p role="status">{status}</p>
  </fieldset>;
}
