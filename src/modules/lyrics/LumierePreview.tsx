import { ProjectionColorsContext, useRuntimeColors } from "./projectionColors";
import { useContext, useEffect, useRef, useState } from "react";
import type { LumiereTuning } from "../../shared/ipc/lyrics";
import type { mountLumiere } from "vncs-lumiere-runtime";
import { toFoliaLines } from "./foliaAdapter";
import type { LyricDocument } from "./types";

export function LumierePreview({ document, time, tuning }: {
  document: LyricDocument; time: number; tuning?: LumiereTuning;
}) {
  const host = useRef<HTMLDivElement>(null);
  const runtime = useRef<Awaited<ReturnType<typeof mountLumiere>>>(undefined);
  const latest = useRef({ time, tuning });
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const colors = useContext(ProjectionColorsContext);
  const latestColors = useRef(colors);
  useEffect(() => { latestColors.current = colors; }, [colors]);
  useRuntimeColors(runtime, status === "ready", colors);
  useEffect(() => {
    const previous = latest.current;
    latest.current = { time, tuning };
    try {
      if (JSON.stringify(previous.tuning) !== JSON.stringify(tuning)) runtime.current?.configure(tuning);
      runtime.current?.render(time);
    } catch (error) {
      runtime.current = undefined;
      console.error("Lumiere frame", error);
      setStatus("error");
    }
  }, [time, tuning]);
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const controller = new AbortController();
    let instance: typeof runtime.current;
    setStatus("loading");
    void (async () => {
      try {
        const lines = toFoliaLines(document).filter((line) => line.fullText.trim());
        if (!lines.length) throw new Error("Lumiere requires lyric text");
        const { mountLumiere } = await import("vncs-lumiere-runtime");
        if (controller.signal.aborted) return;
        const initial = latest.current;
        instance = await mountLumiere(element, lines, document, initial.time, controller.signal, initial.tuning, latestColors.current);
        if (controller.signal.aborted) { instance.destroy(); return; }
        if (initial.tuning !== latest.current.tuning) instance.configure(latest.current.tuning);
        instance.render(latest.current.time);
        runtime.current = instance;
        setStatus("ready");
      } catch (error) {
        if (controller.signal.aborted) return;
        instance?.destroy();
        instance = undefined;
        console.error("Lumiere initialization", error);
        setStatus("error");
      }
    })();
    return () => {
      controller.abort();
      runtime.current = undefined;
      instance?.destroy();
    };
  }, [document]);
  return <div className="sonnet-preview" data-lumiere-status={status}>
    <div ref={host} className="sonnet-preview-canvas" style={{ visibility: status === "error" ? "hidden" : undefined }} />
    {status === "loading" && <p role="status">Carregando Lumiere…</p>}
    {status === "error" && <p role="alert">Não foi possível renderizar Lumiere neste dispositivo.</p>}
  </div>;
}
