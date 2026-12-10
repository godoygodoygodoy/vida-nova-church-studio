import { useEffect, useState } from "react";
import type { OriginalVisualizer, ProjectionColors, ProjectionPaletteSettings } from "../../shared/ipc/lyrics";
import { ColorEditor } from "../settings/AppearanceSettings";

const defaults: ProjectionColors = {
  backgroundColor: "#100819", primaryColor: "#FFFFFF", secondaryColor: "#DFC5FF", accentColor: "#A300E6",
};
const fields: { key: keyof ProjectionColors; name: string }[] = [
  { key: "backgroundColor", name: "Fundo" },
  { key: "primaryColor", name: "Cor principal" },
  { key: "secondaryColor", name: "Cor secundária" },
  { key: "accentColor", name: "Destaque" },
];
const presets = [
  { name: "Violeta", colors: defaults },
  { name: "Âmbar", colors: { backgroundColor: "#181108", primaryColor: "#FFF2D8", secondaryColor: "#E5C9A2", accentColor: "#F6AE4A" } },
  { name: "Floresta", colors: { backgroundColor: "#0B1A14", primaryColor: "#ECF9ED", secondaryColor: "#B7DCC5", accentColor: "#75D4A2" } },
  { name: "Atlântico", colors: { backgroundColor: "#091922", primaryColor: "#E9F6FF", secondaryColor: "#BCD9EC", accentColor: "#62C6E8" } },
];
const empty: ProjectionPaletteSettings = { active: null, saved: [] };

export function ProjectionPaletteControls({ style, onPreview }: {
  style: OriginalVisualizer; onPreview: (style: OriginalVisualizer, colors?: ProjectionColors) => void;
}) {
  const api = window.studio?.lyrics;
  const [stored, setStored] = useState(empty);
  const [draft, setDraft] = useState<ProjectionColors | null>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(Boolean(api));
  const [message, setMessage] = useState<{ text: string; error?: boolean }>();
  const available = style === "still" ? fields.filter(({ key }) => key === "primaryColor" || key === "secondaryColor") : fields;
  const base = style === "still" ? { ...defaults, backgroundColor: "#000000" } : defaults;
  const current = draft ?? base;
  useEffect(() => {
    let active = true;
    void api?.getProjectionPalette(style).then((result) => {
      if (!active) return;
      if (!result.ok) throw new Error();
      setStored(result.value);
      setDraft(result.value.active);
      onPreview(style, result.value.active ?? undefined);
    }).catch(() => { if (active) setMessage({ text: "Não foi possível carregar as paletas.", error: true }); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [api, onPreview, style]);

  function preview(colors: ProjectionColors | null) {
    setDraft(colors);
    setMessage(undefined);
    onPreview(style, colors ?? undefined);
  }
  function select(colors: ProjectionColors) {
    preview(style === "still" ? { ...base, primaryColor: colors.primaryColor, secondaryColor: colors.secondaryColor } : colors);
  }
  async function save(active: ProjectionColors | null, saved = stored.saved) {
    setBusy(true);
    try {
      const result = await api?.saveProjectionPalette(style, { active, saved });
      if (!result?.ok) throw new Error();
      setStored(result.value);
      preview(result.value.active);
      setMessage({ text: active ? "Paleta salva e aplicada à sessão deste estilo." : "Cores padrão restauradas." });
    } catch { setMessage({ text: "Não foi possível salvar a paleta.", error: true }); }
    finally { setBusy(false); }
  }
  function saveNamed() {
    const label = name.trim();
    if (!label) return;
    const saved = [...stored.saved.filter((entry) => entry.name !== label), { name: label, colors: current }];
    void save(current, saved);
  }

  return <details className="projection-palette">
    <summary>Cores da projeção</summary>
    <fieldset disabled={busy}>
      <legend>Paletas do estilo</legend>
      <div className="appearance-palettes">
        {[...presets, ...stored.saved].map(({ name, colors }, index) => <button key={index} type="button" onClick={() => select(colors)}>
          <span className="appearance-palette-strip" aria-hidden="true">
            {available.map(({ key }) => <i key={key} style={{ backgroundColor: colors[key] }} />)}
          </span>{name}
        </button>)}
      </div>
      <div className="appearance-colors">
        {available.map(({ key, name }) => <ColorEditor key={key} name={name} color={current[key]}
          onColor={(color) => preview({ ...current, [key]: color })} />)}
      </div>
      <div className="studio-actions projection-palette-actions">
        <button type="button" className="studio-action-primary" disabled={!api} onClick={() => void save(draft)}>Aplicar à projeção</button>
        <button type="button" disabled={!api} onClick={() => void save(null)}>Restaurar padrão do estilo</button>
        <label>Nome da paleta <input value={name} maxLength={48} onChange={(event) => setName(event.target.value)} /></label>
        <button type="button" disabled={!api || !name.trim() || (stored.saved.length >= 32 && !stored.saved.some((entry) => entry.name === name.trim()))}
          onClick={saveNamed}>Salvar combinação</button>
      </div>
      {message && <p role={message.error ? "alert" : "status"}>{message.text}</p>}
    </fieldset>
  </details>;
}
