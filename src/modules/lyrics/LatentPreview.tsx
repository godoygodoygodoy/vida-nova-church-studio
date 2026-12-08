import { lazy, Suspense, useMemo } from "react";
import type { ClassicTuning } from "../../shared/ipc/lyrics";
import { toFoliaLines } from "./foliaAdapter";
import type { LyricDocument } from "./types";

const Renderer = lazy(() => import("vncs-latent-renderer"));

export function LatentPreview({ document, index, time, paused, tuning }: {
  document: LyricDocument; index: number; time: number; paused: boolean; tuning?: ClassicTuning;
}) {
  const lines = useMemo(() => toFoliaLines(document), [document]);
  return <Suspense fallback={<p role="status">Carregando renderizador…</p>}>
    <Renderer lines={lines} index={index} time={time} paused={paused} tuning={tuning} />
  </Suspense>;
}
