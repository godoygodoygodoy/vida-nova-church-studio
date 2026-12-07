import { useEffect, useRef, useState } from "react";
import { toFoliaLines } from "./foliaAdapter";
import type { SonnetInstance } from "vncs-sonnet-runtime";
import type { LyricDocument } from "./types";

export function SonnetPreview({ document, time, fontScale = 1 }: {
  document: LyricDocument; time: number; fontScale?: number;
}) {
  const host = useRef<HTMLDivElement>(null);
  const runtime = useRef<SonnetInstance | null>(null);
  const latestTime = useRef(time);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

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
        instance = await mountSonnet(element, lines, document, latestTime.current, controller.signal, fontScale);
        if (controller.signal.aborted) {
          instance.destroy();
          return;
        }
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

