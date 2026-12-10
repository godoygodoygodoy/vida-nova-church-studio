import { useEffect, useState } from "react";
import type { OutputApi, OutputRole, ProjectionState } from "../../shared/ipc/projection";
import { SlidePreview } from "../presentations/SlidePreview";
import { motionEnd } from "../motion/engine";
import { SonnetLiveFrame } from "../lyrics/SonnetLiveFrame";
import { ProjectionColorsContext } from "../lyrics/projectionColors";
import { useLyricsSession } from "../lyrics/useLyricsSession";
import "../presentations/presentations.css";
import "./projection.css";

export function useProjection(api?: OutputApi) {
  const [state, setState] = useState<ProjectionState>();
  useEffect(() => {
    let active = true;
    const receive = (snapshot: ProjectionState) => {
      if (active) setState((current) => !current || snapshot.sequence >= current.sequence ? snapshot : current);
    };
    const unsubscribe = api?.subscribe(receive);
    void api?.state().then((result) => { if (result.ok) receive(result.value); }).catch(console.error);
    return () => { active = false; unsubscribe?.(); };
  }, [api]);
  return state;
}

export function LiveOutput({ role }: { role: OutputRole }) {
  const state = useProjection(window.studioOutput);
  const lyrics = useLyricsSession(window.studioOutput?.lyrics);
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const slide = state?.current;
    if (role !== "screen" || !slide || !state || state.black) return;
    const length = Math.max(slide.transition !== "cut" ? 400 : 0, motionEnd(slide.motion, slide.text),
      motionEnd(slide.backgroundMotion), ...(slide.layers ?? []).map((layer) => motionEnd(layer.motion, layer.text)));
    let frame = 0;
    function update() {
      const time = Math.max(0, performance.timeOrigin + performance.now() - state!.startedAt);
      setElapsed(time);
      if (slide!.particles || time < length) frame = requestAnimationFrame(update);
    }
    update();
    return () => cancelAnimationFrame(frame);
  }, [role, state?.startedAt, state?.current, state?.black]);

  if (lyrics) {
    const current = lyrics.document.lines[lyrics.index];
    const next = lyrics.document.lines[lyrics.index + 1];
    if (lyrics.black) return <main className="live-screen" />;
    if (role === "stage") return <main className="live-stage" style={{ backgroundColor: state?.stageBackground }}>
      <header>{lyrics.metadata.title || "Letra"} · {lyrics.index + 1}/{lyrics.document.lines.length}</header>
      <div className="stage-current">{current.text}</div>
      {state?.stageNext && next && <div className="stage-next">Próximo · {next.text}</div>}
    </main>;
    return <main className="live-screen" data-lyrics-line={lyrics.index}>
      <div className="live-frame"><div className="live-current" style={{ visibility: current.text.trim() ? "visible" : "hidden" }}>
        <ProjectionColorsContext.Provider value={lyrics.colors}>
          <SonnetLiveFrame key={lyrics.id} session={lyrics} />
        </ProjectionColorsContext.Provider>
      </div></div>
    </main>;
  }
  if (state?.black) return <main className="live-screen" />;
  if (!state?.current) return role === "stage" && state?.stageIdleText ?
    <main className="live-stage" style={{ backgroundColor: state.stageBackground }}><div className="stage-current">{state.stageIdleText}</div></main> :
    <main className="live-screen" />;
  if (role === "stage") return (
    <main className="live-stage" style={{ backgroundColor: state.stageBackground }}>
      <header>{state.title} · {state.current.section ? `${state.current.section} · ` : ""}{state.index + 1}/{state.count}</header>
      <div className="stage-current">{state.current.text}</div>
      {state.stageNext && state.next && <div className="stage-next">Próximo · {state.next.text}</div>}
    </main>
  );
  const transition = state.current.transition;
  const progress = transition !== "cut" ?
    Math.min(1, Math.max(0, elapsed / 400)) : 1;
  const entrance = transition === "slide" ? { transform: `translateX(${(1 - progress) * 100}%)` } :
    transition === "zoom" ? { transform: `scale(${.85 + progress * .15})`, opacity: progress } :
      transition === "reveal" ? { clipPath: `inset(0 ${100 - progress * 100}% 0 0)` } : { opacity: progress };
  return <main className="live-screen"><div className="live-frame">
    {state.previous && progress < 1 && <SlidePreview slide={state.previous} />}
    <div className="live-current" style={entrance}><SlidePreview key={`${state.current.id}:${state.startedAt}`} slide={state.current} elapsed={elapsed} live /></div>
  </div></main>;
}
