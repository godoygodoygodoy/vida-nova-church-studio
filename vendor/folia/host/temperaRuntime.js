import "pixi.js/unsafe-eval";
import { motionValue } from "framer-motion";
import { DEFAULT_TEMPERA_TUNING } from "../../folia-source/src/types";
import { TemperaPixiRuntime } from "../../folia-source/src/components/visualizer/tempera/createTemperaPixiRuntime";
import { compileTemperaProgram } from "../../folia-source/src/components/visualizer/tempera/temperaProgram";

export async function mountTempera(host, lines, metadata, initialTime, signal, tuning, colors) {
  const settings = { ...DEFAULT_TEMPERA_TUNING, ...tuning };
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
  const program = compileTemperaProgram(lines, seed, { wholeLineLyrics: settings.wholeLineLyrics });
  const runtime = await TemperaPixiRuntime.create({
    host,
    songSeed: seed,
    program,
    theme,
    tuning: settings,
    currentTime,
    lyricsFontScale: 1,
    renderScale: 1,
    antialias: !settings.postProcessEnabled,
    staticMode: false,
    paused: true,
    songTitle: metadata.title,
    songArtist: metadata.artist,
    signal,
  });
  return {
    initialColors: colors,
    async setColors(next, signal) {
      await runtime.swapSong({ seed, program, theme: { ...defaultTheme, ...next }, coverColors: [] }, signal);
      if (!signal.aborted) runtime.renderOnce();
    },
    render(time) {
      currentTime.set(time);
      runtime.renderOnce();
    },
    configure(next) {
      runtime.setTuning({ ...DEFAULT_TEMPERA_TUNING, ...next });
    },
    destroy: () => runtime.destroy(),
  };
}
