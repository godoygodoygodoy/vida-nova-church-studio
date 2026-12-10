import { ProjectionColorsContext } from "./projectionColors";
import { lazy, Suspense, useContext, useMemo } from "react";
import type { StillTuning } from "../../shared/ipc/lyrics";
import { toFoliaLines } from "./foliaAdapter";
import type { LyricDocument } from "./types";

const StillRenderer = lazy(() => import("vncs-still-renderer"));

export function StillPreview({ document, index, tuning }: {
  document: LyricDocument; index: number; tuning?: StillTuning;
}) {
  const colors = useContext(ProjectionColorsContext);
  const lines = useMemo(() => toFoliaLines(document), [document]);
  return <Suspense fallback={<p role="status">Carregando Still…</p>}>
    <StillRenderer lines={lines} colors={colors} index={index} tuning={tuning} />
  </Suspense>;
}
