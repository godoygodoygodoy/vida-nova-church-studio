import { ProjectionColorsContext } from "./projectionColors";
import { lazy, Suspense, useContext, useMemo } from "react";
import type { LatentStyle } from "../../shared/ipc/lyrics";
import { toFoliaLines } from "./foliaAdapter";
import type { LyricDocument } from "./types";

const Renderer = lazy(() => import("vncs-latent-renderer"));

export function LatentPreview({ document, ...surface }: {
  document: LyricDocument; index: number; time: number; paused: boolean;
} & LatentStyle) {
  const colors = useContext(ProjectionColorsContext);
  const lines = useMemo(() => toFoliaLines(document), [document]);
  return <Suspense fallback={<p role="status">Carregando renderizador…</p>}>
    <Renderer lines={lines} colors={colors} {...surface} />
  </Suspense>;
}
