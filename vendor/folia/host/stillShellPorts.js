import { createContext } from "react";

export const VisualizerBackdropContext = createContext(null);

// Still explicitly disables its background. Fail if this pilot is wired to a
// style that actually requires the Folia background or stage-layer registries.
export function VisualizerBackdropLayers({ renderBackground }) {
  if (renderBackground) throw new Error("The VNCS Still pilot does not mount a Folia backdrop.");
  return null;
}
export function FoliumStageLayerSlot() {
  throw new Error("The VNCS Still pilot does not mount Folium player stage layers.");
}
const idle = () => {};
export function usePlayerChrome() {
  return { backButton: null, pointer: { move: idle, leave: idle, down: idle, cancel: idle } };
}
