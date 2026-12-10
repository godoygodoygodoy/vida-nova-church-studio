import { StudioSelect } from "../../components/OptionPicker";
import { useEffect, useState } from "react";
import type { MotionFamily, MotionPreset, MotionSpec, VisualLayer } from "../../shared/ipc/motion";
import type { Slide } from "../../shared/ipc/presentations";
import { SlidePreview } from "../presentations/SlidePreview";
import { builtInPresets, motionEnd, motionNames, newMotion } from "./engine";

const families = Object.keys(motionNames) as MotionFamily[];
const variants: Record<MotionFamily, string[]> = {
  fade: ["Dissolução", "Desfoque", "Dissolução com desfoque"],
  kinetic: ["Subida", "Escala", "Deslocamento lateral"],
  mask: ["Horizontal", "Vertical", "Central"],
  light: ["Clarão", "Luminescência roxa", "Luminescência azul"],
  zoom: ["Aproximação", "Parallax horizontal", "Parallax vertical"],
  transform: ["Deslize horizontal", "Deslize vertical", "Rotação"],
};

export function MotionEditor({ slide, change }: { slide: Slide; change: (slide: Slide) => void }) {
  const api = window.studio?.motion;
  const [target, setTarget] = useState("text");
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [presets, setPresets] = useState<MotionPreset[]>([]);
  const [presetName, setPresetName] = useState("");
  const [favorite, setFavorite] = useState(false);
  const [status, setStatus] = useState("");
  const layer = slide.layers?.find((item) => item.id === target);
  const spec = target === "text" ? slide.motion : target === "background" ? slide.backgroundMotion : layer?.motion;
  const duration = Math.max(3000, motionEnd(slide.motion, slide.text), motionEnd(slide.backgroundMotion),
    ...(slide.layers ?? []).map((item) => motionEnd(item.motion, item.text)));

  useEffect(() => {
    void api?.list().then((result) => {
      if (result.ok) setPresets(result.value);
      else setStatus("Não foi possível carregar os presets.");
    }).catch(() => setStatus("Não foi possível carregar os presets."));
  }, [api]);
  useEffect(() => {
    if (!playing) return;
    const started = performance.now() - time;
    let frame = requestAnimationFrame(function update() {
      const elapsed = performance.now() - started;
      setTime(Math.min(elapsed, duration));
      if (elapsed < duration) frame = requestAnimationFrame(update);
      else setPlaying(false);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing, duration]); // The initial playhead is captured when playback starts.

  function layerPatch(fields: Partial<VisualLayer>) {
    change({ ...slide, layers: slide.layers?.map((item) => item.id === target ? { ...item, ...fields } : item) });
  }
  function apply(motion?: MotionSpec) {
    if (target === "text") change({ ...slide, motion });
    else if (target === "background") change({ ...slide, backgroundMotion: motion });
    else layerPatch({ motion });
  }
  async function store(preset: MotionPreset) {
    try {
      const result = await api?.save(preset);
      if (!result?.ok) throw new Error();
      setPresets((list) => [...list.filter((item) => item.id !== preset.id), result.value]);
      setStatus("Preset salvo.");
    } catch { setStatus("Não foi possível salvar o preset."); }
  }

  const tracks = [
    { id: "text", label: "Texto principal", motion: slide.motion, text: slide.text },
    { id: "background", label: "Fundo", motion: slide.backgroundMotion, text: "" },
    ...(slide.layers ?? []).map((item, index) => ({ id: item.id, label: "Camada " + (index + 1), motion: item.motion, text: item.text })),
  ];

  return <section className="studio-record">
    <h2>Motion Studio</h2>
    <SlidePreview slide={slide} elapsed={time} />
    <label>Timeline · {Math.round(time)} ms <input type="range" min={0} max={duration} step={10}
      value={Math.min(time, duration)} onChange={(event) => { setPlaying(false); setTime(Number(event.target.value)); }} /></label>
    <div className="studio-actions">
      <button onClick={() => { if (time >= duration) setTime(0); setPlaying(!playing); }}>{playing ? "Pausar prévia" : "Reproduzir prévia"}</button>
      <button onClick={() => { setPlaying(false); setTime(0); }}>Reiniciar prévia</button>
    </div>
    <div className="motion-timeline" aria-label="Faixas da timeline">
      {tracks.map((track) => <button key={track.id} className={"motion-track" + (target === track.id ? " active" : "")}
        aria-pressed={target === track.id} onClick={() => setTarget(track.id)}>
        <span className="motion-track-name">{track.label}</span>
        <span className="motion-track-rail"><i style={{
          left: (track.motion ? Math.min(100, track.motion.start / duration * 100) : 0) + "%",
          width: (track.motion ? Math.max(1, (motionEnd(track.motion, track.text) - track.motion.start) / duration * 100) : 0) + "%",
        }} /></span>
        <span className="motion-track-state">{track.motion ? track.motion.duration + " ms" : "Sem animação"}</span>
      </button>)}
    </div>
    <div className="studio-fields">
      <label>Partículas <input type="number" min={0} max={36} value={slide.particles ?? 0} onChange={(event) => {
        if (event.target.validity.valid) change({ ...slide, particles: Number(event.target.value) });
      }} /></label>
    </div>
    <div className="studio-actions">
      <button disabled={(slide.layers?.length ?? 0) >= 16} onClick={() => {
        const item = { id: crypto.randomUUID(), text: "Nova camada", color: "#ffffff", x: 50, y: 80, size: 36 };
        change({ ...slide, layers: [...(slide.layers ?? []), item] });
        setTarget(item.id);
      }}>Adicionar camada</button>
      {layer && <button onClick={() => { change({ ...slide, layers: slide.layers?.filter((item) => item.id !== layer.id) }); setTarget("text"); }}>Remover camada</button>}
    </div>
    {layer && <div className="studio-fields">
      <StudioSelect label="Elemento" value={layer.kind ?? "text"} onChange={(value) => layerPatch({ kind: value as VisualLayer["kind"] })}>
        <option value="text">Texto</option><option value="circle">Círculo</option><option value="rectangle">Retângulo</option>
      </StudioSelect>
      {(!layer.kind || layer.kind === "text") && <label>Conteúdo <input value={layer.text} maxLength={1000}
        onChange={(event) => layerPatch({ text: event.target.value })} /></label>}
      <label>Cor <input type="color" value={layer.color} onChange={(event) => layerPatch({ color: event.target.value })} /></label>
      {([["x", "Posição X (%)", 0, 100], ["y", "Posição Y (%)", 0, 100], ["size", "Tamanho", 12, 200]] as const).map(([key, label, min, max]) =>
        <label key={key}>{label}<input type="number" min={min} max={max} value={layer[key]} onChange={(event) => {
          if (event.target.validity.valid && event.target.value) layerPatch({ [key]: Number(event.target.value) });
        }} /></label>)}
    </div>}
    <StudioSelect label="Família de animação" value={spec?.family ?? ""} onChange={(value) =>
      apply(value ? newMotion(value as MotionFamily) : undefined)}>
      <option value="">Sem animação</option>{families.map((item) => <option key={item} value={item}>{motionNames[item]}</option>)}
    </StudioSelect>
    {spec && <>
      <div className="studio-fields">
        <StudioSelect label="Variante" value={spec.variant} onChange={(value) => apply({ ...spec, variant: Number(value) })}>
          {variants[spec.family].map((item, index) => <option key={item} value={index}>{item}</option>)}
        </StudioSelect>
        {target !== "background" && <StudioSelect label="Unidade" value={spec.unit} onChange={(value) =>
          apply({ ...spec, unit: value as MotionSpec["unit"] })}>
          <option value="block">Bloco</option><option value="line">Linha</option><option value="word">Palavra</option>
        </StudioSelect>}
        <StudioSelect label="Easing" value={spec.easing} onChange={(value) => apply({ ...spec, easing: value as MotionSpec["easing"] })}>
          <option value="linear">Linear</option><option value="in">Acelerar</option><option value="out">Desacelerar</option><option value="in-out">Suave (quadrática)</option><option value="smooth">Suave natural</option><option value="expo">Exponencial</option>
        </StudioSelect>
        {([
          ["start", "Início (ms)", 0, 60000, 1], ["duration", "Duração (ms)", 100, 60000, 1],
          ["speed", "Velocidade", .1, 5, .1], ["stagger", "Atraso entre unidades", 0, 2000, 1],
          ["intensity", "Intensidade", 0, 2, .05],
        ] as const).map(([key, label, min, max, step]) => <label key={key}>{label}
          <input type="number" min={min} max={max} step={step} value={spec[key]} onChange={(event) => {
            if (event.target.validity.valid && event.target.value) apply({ ...spec, [key]: Number(event.target.value) });
          }} /></label>)}
      </div>
      <h3>Keyframes</h3>
      {spec.keyframes.map((frame, index) => <div key={index} className="studio-actions">
        <label>Tempo (%) <input type="number" min={0} max={100} value={Math.round(frame.time * 100)} onChange={(event) => {
          const position = Number(event.target.value) / 100;
          if (!event.target.validity.valid || position <= (spec.keyframes[index - 1]?.time ?? -1) ||
              position >= (spec.keyframes[index + 1]?.time ?? 2)) return;
          apply({ ...spec, keyframes: spec.keyframes.map((item, i) => i === index ? { ...item, time: position } : item) });
        }} /></label>
        <label>Valor (%) <input type="number" min={0} max={100} value={Math.round(frame.value * 100)} onChange={(event) => {
          if (event.target.validity.valid) apply({ ...spec, keyframes: spec.keyframes.map((item, i) =>
            i === index ? { ...item, value: Number(event.target.value) / 100 } : item) });
        }} /></label>
        <button disabled={spec.keyframes.length <= 2} onClick={() =>
          apply({ ...spec, keyframes: spec.keyframes.filter((_, i) => i !== index) })}>Excluir keyframe</button>
      </div>)}
      <button disabled={spec.keyframes.length >= 16} onClick={() => {
        const sorted = [...spec.keyframes];
        const times = sorted.map((item) => item.time);
        const bounds = [0, ...times, 1];
        const start = bounds.slice(0, -1).reduce((best, value, i) => bounds[i + 1] - value > bounds[best + 1] - bounds[best] ? i : best, 0);
        const middle = (bounds[start] + bounds[start + 1]) / 2;
        apply({ ...spec, keyframes: [...sorted, { time: middle, value: .5 }].sort((a, b) => a.time - b.time) });
      }}>Adicionar keyframe</button>
    </>}
    <div className="motion-presets-heading">
      <div><h3>Estilos de animação</h3><p>Escolha uma linguagem visual e ajuste os detalhes abaixo</p></div>
      <span>{builtInPresets.length} estilos</span>
    </div>
    <div className="motion-presets">
      {builtInPresets.map((preset) => <button key={preset.name} className="motion-preset"
        aria-pressed={spec?.family === preset.motion.family && spec.variant === preset.motion.variant}
        title={motionNames[preset.motion.family]} onClick={() => apply(preset.motion)}>
        <span className={"motion-preset-mark " + preset.motion.family} />
        <span><strong>{preset.name}</strong><small>{motionNames[preset.motion.family]}</small></span>
      </button>)}
    </div>
    <label><input type="checkbox" checked={favorite} onChange={(event) => setFavorite(event.target.checked)} /> Somente favoritos</label>
    {presets.filter((item) => !favorite || item.favorite).map((item) => <div key={item.id} className="studio-actions">
      <button onClick={() => apply(item.motion)}>{item.name}</button>
      <button onClick={() => void store({ ...item, favorite: !item.favorite })}>{item.favorite ? "Tirar dos favoritos" : "Favoritar"}</button>
      <button onClick={() => void store({ ...item, id: crypto.randomUUID(), name: `${item.name.slice(0, 111)} — cópia` })}>Duplicar preset</button>
      <button onClick={() => void api?.remove(item.id).then((result) => {
        if (!result.ok || !result.value) throw new Error();
        setPresets((list) => list.filter((preset) => preset.id !== item.id));
      }).catch(() => setStatus("Não foi possível excluir o preset."))}>Excluir preset</button>
    </div>)}
    <div className="studio-actions">
      <label>Nome da variação <input value={presetName} maxLength={120} onChange={(event) => setPresetName(event.target.value)} /></label>
      <button disabled={!spec || !presetName.trim()} onClick={() => {
        if (spec) void store({ id: crypto.randomUUID(), name: presetName, favorite: false, motion: spec });
      }}>Salvar variação</button>
    </div>
    <p role="status">{status}</p>
  </section>;
}
