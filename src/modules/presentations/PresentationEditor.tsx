import { useEffect, useState } from "react";
import type { Presentation, Slide } from "../../shared/ipc/presentations";
import type { MediaAsset } from "../../shared/ipc/media";
import { SlidePreview } from "./SlidePreview";
import { MotionEditor } from "../motion/MotionEditor";

export function newSlide(): Slide {
  return {
    id: crypto.randomUUID(), text: "", background: "#161022", color: "#ffffff",
    font: "Arial", size: 72, weight: 600, align: "center", vertical: "center",
    spacing: 0, lineHeight: 1.2, margin: 8, opacity: 1, mediaId: null,
    advance: "inherit", duration: 5000, transition: "cut",
  };
}

export function PresentationEditor({ document, index, select, change, motionMode }: {
  document: Presentation; index: number; select: (index: number) => void;
  change: (document: Presentation) => void;
  motionMode: boolean;
}) {
  const slide = document.slides[index];
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [mediaError, setMediaError] = useState(false);
  useEffect(() => {
    void window.studio?.media.list().then((result) => {
      if (result.ok) setMedia(result.value.filter((asset) => asset.display === "image" || asset.display === "video"));
      else setMediaError(true);
    }).catch(() => setMediaError(true));
  }, []);
  const slides = (list: Slide[], next = index) => {
    change({ ...document, slides: list });
    select(next);
  };
  const patch = <K extends keyof Slide>(key: K, value: Slide[K]) =>
    slides(document.slides.map((item, i) => i === index ? { ...item, [key]: value } : item));
  function move(from: number, to: number) {
    if (from === to || !document.slides[from] || !document.slides[to]) return;
    const list = [...document.slides];
    const [item] = list.splice(from, 1);
    list.splice(to, 0, item);
    slides(list, to);
  }

  return (
    <div className="presentation-editor">
      <label>Título <input value={document.title} maxLength={120}
        onChange={(event) => change({ ...document, title: event.target.value })} /></label>
      <div className="studio-fields">
        <label>Avanço <select value={document.mode} onChange={(event) =>
          change({ ...document, mode: event.target.value as Presentation["mode"] })}>
          <option value="manual">Manual</option><option value="automatic">Automático</option>
          <option value="custom">Personalizado</option>
        </select></label>
        <label>Intervalo padrão (ms) <input type="number" min={500} max={3600000} value={document.interval}
          onChange={(event) => { if (event.target.validity.valid && event.target.value) change({ ...document, interval: Number(event.target.value) }); }} /></label>
      </div>
      <div className="slide-strip" aria-label="Slides">
        {document.slides.map((item, position) => (
          <button key={item.id} aria-pressed={position === index} aria-label={`Slide ${position + 1}`}
            onClick={() => select(position)} draggable
            onDragStart={(event) => event.dataTransfer.setData("application/x-vncs-slide", String(position))}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => { event.preventDefault(); const from = event.dataTransfer.getData("application/x-vncs-slide"); if (from) move(Number(from), position); }}>
            <SlidePreview slide={item} thumbnail /><span>Slide {position + 1}</span>
          </button>
        ))}
      </div>
      <div className="studio-actions">
        <button disabled={document.slides.length >= 250} onClick={() => slides([...document.slides, newSlide()], document.slides.length)}>Adicionar slide</button>
        {slide && <>
          <button disabled={index === 0} onClick={() => move(index, index - 1)}>Mover antes</button>
          <button disabled={index === document.slides.length - 1} onClick={() => move(index, index + 1)}>Mover depois</button>
          <button disabled={document.slides.length >= 250} onClick={() => {
            const list = [...document.slides]; list.splice(index + 1, 0, { ...slide, id: crypto.randomUUID() }); slides(list, index + 1);
          }}>Duplicar slide</button>
          <button onClick={() => slides(document.slides.filter((item) => item.id !== slide.id), Math.max(0, index - 1))}>Excluir slide</button>
        </>}
      </div>
      {slide && <>
        {motionMode ? <MotionEditor key={slide.id} slide={slide} change={(updated) =>
          slides(document.slides.map((item, i) => i === index ? updated : item))} /> : <SlidePreview slide={slide} />}
        <label>Texto do slide <textarea maxLength={10000} value={slide.text} onChange={(event) => patch("text", event.target.value)} /></label>
        <label>Mídia de fundo <select value={slide.mediaId ?? ""} onChange={(event) => {
          const asset = media.find((item) => item.id === event.target.value);
          const mediaType = asset?.display === "image" || asset?.display === "video" ? asset.display : undefined;
          slides(document.slides.map((item, i) => i === index ?
            { ...item, mediaId: asset?.id ?? null, mediaType } : item));
        }}>
          <option value="">Cor sólida</option>
          {media.map((asset) => <option key={asset.id} value={asset.id}>{asset.original_name}</option>)}
        </select></label>
        {slide.mediaType === "video" && <label>
          <input type="checkbox" checked={slide.videoAudio ?? false}
            onChange={(event) => patch("videoAudio", event.target.checked)} /> Reproduzir áudio do vídeo no telão
        </label>}
        {mediaError && <p role="alert">Não foi possível carregar a biblioteca de mídia.</p>}
        <div className="studio-fields">
          <label>Fonte <select value={slide.font} onChange={(event) => patch("font", event.target.value as Slide["font"])}>
            <option>Arial</option><option>Georgia</option><option>Verdana</option>
          </select></label>
          <label>Peso <select value={slide.weight} onChange={(event) => patch("weight", Number(event.target.value))}>
            <option value={400}>Regular</option><option value={600}>Seminegrito</option><option value={700}>Negrito</option>
          </select></label>
          <label>Alinhamento <select value={slide.align} onChange={(event) => patch("align", event.target.value as Slide["align"])}>
            <option value="left">Esquerda</option><option value="center">Centro</option><option value="right">Direita</option>
          </select></label>
          <label>Posição <select value={slide.vertical} onChange={(event) => patch("vertical", event.target.value as Slide["vertical"])}>
            <option value="start">Topo</option><option value="center">Centro</option><option value="end">Base</option>
          </select></label>
          <label>Cor do texto <input type="color" value={slide.color} onChange={(event) => patch("color", event.target.value)} /></label>
          <label>Fundo <input type="color" value={slide.background} onChange={(event) => patch("background", event.target.value)} /></label>
          {([
            ["size", "Tamanho", 12, 200, 1], ["spacing", "Espaçamento", 0, 20, 0.5],
            ["lineHeight", "Entrelinhas", 1, 3, 0.1], ["margin", "Margens (%)", 0, 24, 1],
            ["opacity", "Opacidade", 0, 1, 0.05], ["duration", "Duração (ms)", 500, 3600000, 1],
          ] as const).map(([key, label, min, max, step]) => <label key={key}>{label}
            <input type="number" min={min} max={max} step={step} value={slide[key]} onChange={(event) => {
              if (event.target.validity.valid && event.target.value) patch(key, Number(event.target.value));
            }} />
          </label>)}
          <label>Regra do slide <select value={slide.advance} onChange={(event) => patch("advance", event.target.value as Slide["advance"])}>
            <option value="inherit">Herdar</option><option value="manual">Manual</option><option value="automatic">Automática</option>
          </select></label>
          <label>Transição <select value={slide.transition} onChange={(event) => patch("transition", event.target.value as Slide["transition"])}>
            <option value="cut">Corte</option><option value="fade">Dissolução</option>
            {(motionMode || slide.transition === "slide") && <option value="slide">Deslocamento</option>}
            {(motionMode || slide.transition === "zoom") && <option value="zoom">Aproximação</option>}
            {(motionMode || slide.transition === "reveal") && <option value="reveal">Revelação</option>}
          </select></label>
        </div>
      </>}
    </div>
  );
}
