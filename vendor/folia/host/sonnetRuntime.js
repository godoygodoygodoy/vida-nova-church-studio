// VNCS host bridge. The renderer and its dependencies are built from the pinned Folia source.
// Pixi's compatibility entry replaces generated functions so Electron can keep its existing CSP.
import "pixi.js/unsafe-eval";
import { motionValue } from "framer-motion";
import { DEFAULT_SONNET_TUNING } from "../../folia-source/src/types";
import { SonnetPixiRuntime } from "../../folia-source/src/components/visualizer/sonnet/createSonnetPixiRuntime";
import { compileSonnetProgram } from "../../folia-source/src/components/visualizer/sonnet/sonnetProgram";

export async function mountSonnet(host, lines, metadata, initialTime, signal, fontScale, tuning, colors) {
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
  const program = compileSonnetProgram(lines, seed);
  const runtime = await SonnetPixiRuntime.create({
    host,
    program,
    songSeed: seed,
    songTitle: metadata.title,
    songArtist: metadata.artist,
    theme,
    tuning: tuning ? { ...DEFAULT_SONNET_TUNING, ...tuning } : DEFAULT_SONNET_TUNING,
    renderScale: 1,
    antialias: true,
    antialiasMode: "auto",
    smartBeatEnabled: false,
    currentTime,
    lyricsFontScale: fontScale,
    staticMode: false,
    transparentBackground: false,
    paused: true,
    signal,
  });
  return {
    initialColors: colors,
    configure(tuning) {
      runtime.setTuning(tuning ? { ...DEFAULT_SONNET_TUNING, ...tuning } : DEFAULT_SONNET_TUNING);
      runtime.renderOnce();
    },
    async setColors(next, signal) {
      await runtime.swapSong({ seed, program, theme: { ...defaultTheme, ...next } }, signal);
      if (!signal.aborted) runtime.renderOnce();
    },
    render(time) {
      currentTime.set(time);
      runtime.renderOnce();
    },
    destroy: () => runtime.destroy(),
  };
}

