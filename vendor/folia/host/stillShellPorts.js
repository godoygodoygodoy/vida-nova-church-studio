import { createContext, createElement, useContext } from "react";

export const VisualizerBackdropContext = createContext(null);
export const HostBackgroundContext = createContext(null);

// Still explicitly disables its background. Fail if this pilot is wired to a
// style that actually requires the Folia background or stage-layer registries.
export function VisualizerBackdropLayers({ renderBackground, theme, audioPower, audioBands, sharedProps }) {
  const Background = useContext(HostBackgroundContext);
  if (!renderBackground) return null;
  if (!Background) throw new Error("This Folia style requires a background provider.");
  return createElement(Background, {
    theme, audioPower, audioBands,
    coverUrl: sharedProps?.coverUrl,
    staticMode: Boolean(sharedProps?.staticMode || sharedProps?.backgroundStaticMode),
    paused: sharedProps?.paused,
    tuning: sharedProps?.background?.latent?.tuning,
  });
}
export function FoliumStageLayerSlot() {
  throw new Error("The VNCS Still pilot does not mount Folium player stage layers.");
}
const idle = () => {};
export function usePlayerChrome() {
  return { backButton: null, pointer: { move: idle, leave: idle, down: idle, cancel: idle } };
}
