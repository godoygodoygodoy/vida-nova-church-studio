import { useMotionValue } from "framer-motion";
import { resolvePlayerSubtitleBottomFromPresence } from "../../folia-source/src/utils/playerBottomBarLayout";

// VNCS projection has no floating Folia playback controls.
export function usePlayerSubtitleBottomPx() {
  return useMotionValue(resolvePlayerSubtitleBottomFromPresence(0, 0));
}
export function usePlayerSubtitleYieldsToDock() {
  return false;
}
