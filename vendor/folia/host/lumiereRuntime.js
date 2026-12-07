import "pixi.js/unsafe-eval";
import { motionValue } from "framer-motion";
import { DEFAULT_LUMIERE_TUNING } from "../../folia-source/src/types";
import { LumierePixiRuntime } from "../../folia-source/src/components/visualizer/lumiere/createLumierePixiRuntime";
import { compileLumiereProgram } from "../../folia-source/src/components/visualizer/lumiere/lumiereProgram";
import { resolveLumiereCompileOptions } from "../../folia-source/src/components/visualizer/lumiere/lumiereRuntimeTuning";

export async function mountLumiere(host, lines, metadata, initialTime, signal, tuning) {
  const settings = { ...DEFAULT_LUMIERE_TUNING, ...tuning };
  const seed = JSON.stringify([metadata.title, metadata.artist, lines[0]?.fullText]);
  const currentTime = motionValue(initialTime);
  const runtime = await LumierePixiRuntime.create({
    host,
    song: {
      seed,
      program: compileLumiereProgram(lines, seed, {}, resolveLumiereCompileOptions(settings)),
      theme: {
        name: "VNCS",
        backgroundColor: "#100819",
        primaryColor: "#ffffff",
        accentColor: "#a300e6",
        secondaryColor: "#dfc5ff",
        fontStyle: "sans",
        animationIntensity: "normal",
      },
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
