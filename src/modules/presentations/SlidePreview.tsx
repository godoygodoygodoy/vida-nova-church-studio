import { useState } from "react";
import type { Slide } from "../../shared/ipc/presentations";
import { mediaUrl } from "../../shared/ipc/media";
import type { MotionSpec } from "../../shared/ipc/motion";
import { motionStyle } from "../motion/engine";

function SlideMedia({ id, video, elapsed, audible }: { id: string; video: boolean; elapsed: number; audible: boolean }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <p className="slide-media-error">Mídia indisponível</p>;
  if (video) return <video src={mediaUrl(id)} className="slide-media" muted={!audible} autoPlay loop playsInline
    onLoadedMetadata={(event) => {
      const element = event.currentTarget;
      if (Number.isFinite(elapsed) && Number.isFinite(element.duration) && element.duration > 0) {
        element.currentTime = elapsed / 1000 % element.duration;
      }
    }} onError={() => setFailed(true)} />;
  return <img src={mediaUrl(id)} alt="" className="slide-media" onError={() => setFailed(true)} />;
}

function AnimatedText({ text, motion, elapsed }: { text: string; motion?: MotionSpec; elapsed: number }) {
  if (!motion || !Number.isFinite(elapsed)) return <>{text}</>;
  if (motion.unit === "block") return <div style={motionStyle(motion, elapsed)}>{text}</div>;
  if (motion.unit === "line") return <div>{text.split("\n").map((line, index) =>
    <div key={index} style={motionStyle(motion, elapsed, index)}>{line || "\u00a0"}</div>)}</div>;
  let word = 0;
  return <div>{text.split(/(\s+)/).map((part, index) => /^\s*$/.test(part) ? part :
    <span key={index} style={{ display: "inline-block", ...motionStyle(motion, elapsed, word++) }}>{part}</span>)}</div>;
}

export function SlidePreview({ slide, thumbnail = false, elapsed = Infinity, live = false }: {
  slide: Slide; thumbnail?: boolean; elapsed?: number; live?: boolean;
}) {
  return (
    <div className="slide-preview" style={{ backgroundColor: slide.background, color: slide.color }}>
      <div className="slide-backdrop" style={slide.backgroundMotion && Number.isFinite(elapsed) ?
        motionStyle(slide.backgroundMotion, elapsed) : undefined}>
        {slide.mediaId && !(thumbnail && slide.mediaType === "video") &&
          <SlideMedia key={slide.mediaId} id={slide.mediaId} video={slide.mediaType === "video"}
            elapsed={elapsed} audible={live && slide.videoAudio === true} />}
      </div>
      {!thumbnail && Number.isFinite(elapsed) && !!slide.particles && <div className="slide-particles" aria-hidden="true">
        {Array.from({ length: slide.particles }, (_, i) => <i key={i} style={{
          left: `${(13 + i * 67) % 100}%`,
          top: `${((i * 41 - elapsed / (180 + i % 7 * 40)) % 100 + 100) % 100}%`,
          opacity: .15 + i % 5 * .09,
        }} />)}
      </div>}
      <div className="slide-text" style={{
        justifyContent: slide.vertical,
        textAlign: slide.align,
        fontFamily: slide.font,
        fontSize: `${slide.size / 12.8}cqw`,
        fontWeight: slide.weight,
        letterSpacing: `${slide.spacing / 12.8}cqw`,
        lineHeight: slide.lineHeight,
        padding: `${slide.margin}%`,
        opacity: slide.opacity,
      }}><AnimatedText text={slide.text} motion={slide.motion} elapsed={elapsed} /></div>
      {slide.layers?.map((layer) => <div className="slide-layer" key={layer.id}
        style={{ left: `${layer.x}%`, top: `${layer.y}%`, color: layer.color, fontSize: `${layer.size / 12.8}cqw` }}>
        {layer.kind === "circle" || layer.kind === "rectangle" ? <div style={{
          width: `${layer.size / 5}cqw`, height: `${layer.size / (layer.kind === "circle" ? 5 : 10)}cqw`,
          backgroundColor: layer.color, borderRadius: layer.kind === "circle" ? "50%" : undefined,
          ...(layer.motion && Number.isFinite(elapsed) ? motionStyle(layer.motion, elapsed) : {}),
        }} /> : <AnimatedText text={layer.text} motion={layer.motion} elapsed={elapsed} />}
      </div>)}
    </div>
  );
}
