import "pixi.js/unsafe-eval";
import { motionValue } from "framer-motion";
import { DEFAULT_LUMIERE_TUNING } from "../../folia-source/src/types";
import { LumierePixiRuntime } from "../../folia-source/src/components/visualizer/lumiere/createLumierePixiRuntime";
import { compileLumiereProgram } from "../../folia-source/src/components/visualizer/lumiere/lumiereProgram";
import { resolveLumiereCompileOptions } from "../../folia-source/src/components/visualizer/lumiere/lumiereRuntimeTuning";

export async function mountLumiere(host, lines, metadata, initialTime, signal, tuning, colors) {
  const settings = { ...DEFAULT_LUMIERE_TUNING, ...tuning };
  const seed = JSON.stringify([metadata.title, metadata.artist, lines[0]?.fullText]);
  const currentTime = motionValue(initialTime);
  const defaultTheme = {
        name: "VNCS",
        backgroundColor: "#100819",
        primaryColor: "#ffffff",
        accentColor: "#a300e6",
        secondaryColor: "#dfc5ff",
        fontStyle: "sans",
        animationIntensity: "normal",
      };
  const theme = { ...defaultTheme, ...colors };
  const program = compileLumiereProgram(lines, seed, {}, resolveLumiereCompileOptions(settings));
  const runtime = await LumierePixiRuntime.create({
    host,
    song: {
      seed,
      program,
      theme,
    },
    metadata,
    tuning: settings,
    currentTime,
    audioPower: motionValue(0),
    audioBands: { bass: motionValue(0), lowMid: motionValue(0), mid: motionValue(0), vocal: motionValue(0), treble: motionValue(0) },
    staticMode: false,
    showText: true,
    paused: true,
    renderScale: 1,
    antialias: false,
    signal,
  });
  return {
    initialColors: colors,
    async setColors(next, signal) {
      await runtime.swapSong({ seed, program, theme: { ...defaultTheme, ...next } }, signal);
      if (!signal.aborted) runtime.renderOnce();
    },
    render(time) {
      currentTime.set(time);
      runtime.renderOnce();
    },
    configure(next) {
      runtime.setTuning({ ...DEFAULT_LUMIERE_TUNING, ...next });
    },
    destroy: () => runtime.destroy(),
  };
}
