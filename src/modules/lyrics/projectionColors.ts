import { createContext, useEffect, useRef, type RefObject } from "react";
import type { ProjectionColors } from "../../shared/ipc/lyrics";

export const ProjectionColorsContext = createContext<ProjectionColors | undefined>(undefined);
type ColorRuntime = {
  initialColors?: ProjectionColors;
  setColors(colors: ProjectionColors | undefined, signal: AbortSignal): Promise<void>;
};

export function useRuntimeColors(runtime: RefObject<ColorRuntime | null | undefined>, ready: boolean, colors?: ProjectionColors) {
  const encoded = colors ? JSON.stringify(colors) : "";
  const applied = useRef(new WeakMap<ColorRuntime, string>());
  useEffect(() => {
    if (!ready || !runtime.current) return;
    const controller = new AbortController();
    const instance = runtime.current;
    if ((applied.current.get(instance) ?? (instance.initialColors ? JSON.stringify(instance.initialColors) : "")) === encoded) return;
    const timer = window.setTimeout(() => {
      const next = encoded ? JSON.parse(encoded) as ProjectionColors : undefined;
      void instance.setColors(next, controller.signal).then(() => {
        if (!controller.signal.aborted) applied.current.set(instance, encoded);
      }).catch((error) => {
        if (!controller.signal.aborted) console.error("Falha ao aplicar as cores da projeção.", error);
      });
    }, 60);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [runtime, ready, encoded]);
}
