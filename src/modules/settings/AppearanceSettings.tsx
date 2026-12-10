import { useEffect, useId, useRef, useState } from "react";
import type { AppearanceMode } from "../../shared/ipc/preferences";
import { fromHsl, palettes, toHsl, validHex } from "./appearance";
import type { useAppearance } from "./useAppearance";

const modes: { value: AppearanceMode; label: string; summary: string }[] = [
  { value: "system", label: "Sistema", summary: "Acompanha o Windows" },
  { value: "light", label: "Claro", summary: "Superfícies em marfim" },
  { value: "dark", label: "Escuro", summary: "Superfícies em azul profundo" },
];
const roles = ["Marfim · superfícies", "Areia · detalhes", "Água · destaque", "Azul profundo · ações"];

export function ColorEditor({ name, color, onColor }: { name: string; color: string; onColor: (color: string) => void }) {
  const id = useId();
  const [entered, setEntered] = useState(color);
  const [open, setOpen] = useState(false);
  const [hsl, setHsl] = useState(() => toHsl(color));
  const sliderColor = useRef<string>(undefined);
  const [copyStatus, setCopyStatus] = useState("");
  useEffect(() => {
    setEntered(color);
    if (color !== sliderColor.current) setHsl(toHsl(color));
  }, [color]);
  const invalid = !validHex(entered);
  function adjust(index: number, value: number) {
    const next = hsl.map((item, position) => position === index ? value : item);
    setHsl(next);
    sliderColor.current = fromHsl(next[0], next[1], next[2]);
    onColor(sliderColor.current);
  }
  return <details className="appearance-color" open={open} onToggle={(event) => {
    const next = event.currentTarget.open;
    setOpen(next);
    if (next) setHsl(toHsl(color));
  }}>
    <summary><span className="appearance-swatch" style={{ backgroundColor: color }} /><span>{name}</span><code>{color}</code></summary>
    <div className="appearance-color-editor">
      <label htmlFor={id}>Código HEX</label>
      <div className="appearance-hex">
        <input id={id} value={entered} maxLength={7} spellCheck={false} aria-invalid={invalid}
          aria-describedby={invalid ? id + "-error" : undefined}
          onChange={(event) => {
            const next = event.target.value.toUpperCase();
            setEntered(next);
            if (validHex(next)) { setHsl(toHsl(next)); onColor(next); }
          }} />
        <button type="button" onClick={async () => {
          try {
            const result = await window.studio?.storage.copyReference(color);
            if (!result?.ok) throw new Error();
            setCopyStatus("Código copiado.");
          } catch { setCopyStatus("Não foi possível copiar."); }
        }}>Copiar HEX</button>
      </div>
      {invalid && <small id={id + "-error"} role="alert">Use # seguido de seis dígitos hexadecimais.</small>}
      {["Tonalidade", "Saturação", "Luminosidade"].map((label, index) => <label className="appearance-range" key={label}>
        <span>{label}</span><output>{hsl[index]}{index ? "%" : "°"}</output>
        <input type="range" className={index === 0 ? "appearance-hue" : undefined} min={0}
          max={index === 0 ? 359 : 100} value={hsl[index]} onChange={(event) => adjust(index, Number(event.target.value))} />
      </label>)}
      {copyStatus && <small role="status">{copyStatus}</small>}
    </div>
  </details>;
}

export function AppearanceSettings({ appearance }: { appearance: ReturnType<typeof useAppearance> }) {
  const { value, preview, busy, dirty, save, reset, message } = appearance;
  return <section className="appearance-settings" aria-labelledby="appearance-title">
    <header><h2 id="appearance-title">Aparência</h2><p>Os ajustes aparecem imediatamente na interface do operador.</p></header>
    <fieldset disabled={busy}><legend>Tema</legend>
      <div className="appearance-modes">
        {modes.map((mode) => <label key={mode.value}>
          <input type="radio" name="appearance-mode" checked={value.mode === mode.value}
            onChange={() => preview({ ...value, mode: mode.value })} />
          <strong>{mode.label}</strong><small>{mode.summary}</small>
        </label>)}
      </div>
    </fieldset>
    <fieldset disabled={busy}><legend>Paletas</legend>
      <div className="appearance-palettes">
        {palettes.map(({ name, colors }) => <button type="button" key={name}
          aria-pressed={colors.every((color, index) => color.toUpperCase() === value.palette[index].toUpperCase())}
          onClick={() => preview({ ...value, palette: colors })}>
          <span className="appearance-palette-strip" aria-hidden="true">
            {colors.map((color) => <i key={color} style={{ backgroundColor: color }} />)}
          </span>
          {name}
        </button>)}
      </div>
    </fieldset>
    <fieldset disabled={busy}><legend>Cores individuais</legend>
      <div className="appearance-colors">
        {value.palette.map((color, index) => <ColorEditor key={roles[index]} name={roles[index]} color={color}
          onColor={(next) => {
            const palette = [...value.palette] as typeof value.palette;
            palette[index] = next;
            preview({ ...value, palette });
          }} />)}
      </div>
    </fieldset>
    <div className="studio-actions appearance-actions">
      <button className="studio-action-primary" disabled={busy || !dirty} onClick={() => void save()}>Salvar aparência</button>
      <button disabled={busy || !dirty} onClick={reset}>Descartar ajustes</button>
      <button disabled={busy} onClick={() => preview({ ...value, palette: palettes[0].colors })}>Restaurar paleta original</button>
    </div>
    {message && <p className="appearance-message" role={message.error ? "alert" : "status"}>{message.text}</p>}
  </section>;
}
