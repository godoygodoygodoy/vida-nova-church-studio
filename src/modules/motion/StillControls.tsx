import { useEffect, useState } from "react";
import type { StillTuning } from "../../shared/ipc/lyrics";

const defaults: StillTuning = {
  lyricsFontScale: 1, subtitleFontScale: 1, hideTranslationSubtitle: false,
};
const sliders = [
  ["lyricsFontScale", "Tamanho da letra"],
  ["subtitleFontScale", "Tamanho da tradução"],
] as const;

export function StillControls({ onChange, hasTranslation }: {
  onChange: (tuning?: StillTuning) => void; hasTranslation: boolean;
}) {
  const api = window.studio?.lyrics;
  const [draft, setDraft] = useState(defaults);
  const [busy, setBusy] = useState(!!api);
  const [status, setStatus] = useState("");
  useEffect(() => {
    let active = true;
    void api?.getStillTuning().then((result) => {
      if (!active) return;
      if (!result.ok) { setStatus("Falha ao carregar os ajustes do Still."); return; }
      setDraft(result.value ?? defaults);
      onChange(result.value ?? undefined);
    }).catch(() => { if (active) setStatus("Falha ao carregar os ajustes do Still."); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [api, onChange]);

  async function save(tuning: StillTuning | null) {
    if (!api) return;
    setBusy(true);
    try {
      const result = await api.saveStillTuning(tuning);
      if (!result.ok) throw new Error();
      setDraft(result.value ?? defaults);
      onChange(result.value ?? undefined);
      setStatus(tuning ? "Ajustes aplicados e salvos." : "Padrão original restaurado.");
    } catch { setStatus("Falha ao salvar os ajustes do Still."); }
    finally { setBusy(false); }
  }
  function edit(next: StillTuning) {
    setDraft(next);
    onChange(next);
    setStatus("");
  }

  return <fieldset className="sonnet-tuning" disabled={busy || !api}>
    <legend>Ajustes do Still</legend>
    {sliders.map(([property, label]) => <label key={property}>
      <span>{label}</span><output>{draft[property].toFixed(1)}</output>
      <input type="range" min={0.5} max={2} disabled={property === "subtitleFontScale" && (!hasTranslation || draft.hideTranslationSubtitle)} step={0.1} value={draft[property]}
        onChange={(event) => edit({ ...draft, [property]: Number(event.target.value) })} />
    </label>)}
    <label className="sonnet-tuning-toggle"><input type="checkbox" checked={draft.hideTranslationSubtitle}
      disabled={!hasTranslation} onChange={(event) => edit({ ...draft, hideTranslationSubtitle: event.target.checked })} /> Ocultar tradução</label>
    <div className="studio-actions">
      <button className="studio-action-primary" onClick={() => void save(draft)}>Aplicar e salvar</button>
      <button onClick={() => void save(null)}>Restaurar padrão</button>
    </div>
    <p role="status">{status}</p>
  </fieldset>;
}
