import { ProjectionColorsContext, useRuntimeColors } from "./projectionColors";
import { useContext, useEffect, useRef, useState } from "react";
import { toFoliaLines } from "./foliaAdapter";
import type { SonnetInstance } from "vncs-sonnet-runtime";
import type { LyricDocument } from "./types";
import type { SonnetTuning } from "../../shared/ipc/lyrics";

export function SonnetPreview({ document, time, fontScale = 1, tuning }: {
  document: LyricDocument; time: number; fontScale?: number; tuning?: SonnetTuning;
}) {
  const host = useRef<HTMLDivElement>(null);
  const runtime = useRef<SonnetInstance | null>(null);
  const latestTime = useRef(time);
  const latestTuning = useRef(tuning);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const colors = useContext(ProjectionColorsContext);
  const latestColors = useRef(colors);
  useEffect(() => { latestColors.current = colors; }, [colors]);
  useRuntimeColors(runtime, status === "ready", colors);

  useEffect(() => {
    if (JSON.stringify(tuning) === JSON.stringify(latestTuning.current)) return;
    latestTuning.current = tuning;
    try { runtime.current?.configure(tuning); }
    catch (error) {
      runtime.current = null;
      console.error("Sonnet tuning", error);
      setStatus("error");
    }
  }, [tuning]);

  useEffect(() => {
    latestTime.current = time;
    try {
      runtime.current?.render(time);
    } catch (error) {
      runtime.current = null;
      console.error("Sonnet frame", error);
      setStatus("error");
    }
  }, [time]);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const controller = new AbortController();
    let instance: SonnetInstance | undefined;
    setStatus("loading");
    void (async () => {
      try {
        const lines = toFoliaLines(document).filter((line) => line.fullText.trim());
        if (!lines.length) throw new Error("Sonnet requires lyric text");
        const { mountSonnet } = await import("vncs-sonnet-runtime");
        if (controller.signal.aborted) return;
        const initialTuning = latestTuning.current;
        instance = await mountSonnet(element, lines, document, latestTime.current, controller.signal, fontScale, initialTuning, latestColors.current);
        if (controller.signal.aborted) {
          instance.destroy();
          return;
        }
        if (initialTuning !== latestTuning.current) instance.configure(latestTuning.current);
        instance.render(latestTime.current);
        runtime.current = instance;
        setStatus("ready");
      } catch (error) {
        if (controller.signal.aborted) return;
        instance?.destroy();
        instance = undefined;
        console.error("Sonnet initialization", error);
        setStatus("error");
      }
    })();
    return () => {
      controller.abort();
      runtime.current = null;
      instance?.destroy();
    };
  }, [document, fontScale]);

  return <div className="sonnet-preview" data-sonnet-status={status}>
    <div ref={host} className="sonnet-preview-canvas" style={{ visibility: status === "error" ? "hidden" : undefined }} />
    {status === "loading" && <p role="status">Carregando Sonnet…</p>}
    {status === "error" && <p role="alert">Não foi possível renderizar a prévia Sonnet neste dispositivo.</p>}
  </div>;
}

