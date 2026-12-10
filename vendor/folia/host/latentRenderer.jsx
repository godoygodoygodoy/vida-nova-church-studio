import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motionValue } from "framer-motion";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import Classic from "../../folia-source/src/components/visualizer/classic/Visualizer";
import Tilt from "../../folia-source/src/components/visualizer/tilt/VisualizerTilt";
import LatentBackground from "../../folia-source/src/components/visualizer/backgrounds/latent/LatentBackground";
import { DEFAULT_CLASSIC_TUNING, DEFAULT_TILT_TUNING } from "../../folia-source/src/types";
import { HostBackgroundContext } from "./stillShellPorts";
import { MotionStyleRootContext, motionStyleRoot } from "./lyricsMotion";
import utilities from "./latentUtilities.css?inline";

const defaultTheme = {
  name: "VNCS", backgroundColor: "#100819", primaryColor: "#ffffff",
  accentColor: "#a300e6", secondaryColor: "#dfc5ff", fontStyle: "sans", animationIntensity: "normal",
};
const i18n = createInstance();
void i18n.init({
  lng: "pt-BR", initAsync: false, keySeparator: false,
  resources: { "pt-BR": { translation: { "ui.waitingForMusic": "Aguardando letras" } } },
});

export default function LatentRenderer({ lines, index, time, paused, style, tuning, colors }) {
  const theme = useMemo(() => ({ ...defaultTheme, ...colors }), [colors]);
  const host = useRef(null);
  const [surface, setSurface] = useState(null);
  const signals = useMemo(() => ({
    currentTime: motionValue(time), audioPower: motionValue(0),
    audioBands: { bass: motionValue(0), lowMid: motionValue(0), mid: motionValue(0), vocal: motionValue(0), treble: motionValue(0) },
  }), []);
  const settings = useMemo(() => style === "tilt"
    ? { tiltTuning: { ...DEFAULT_TILT_TUNING, ...tuning } }
    : { classicTuning: { ...DEFAULT_CLASSIC_TUNING, ...tuning } }, [style, tuning]);
  const Renderer = style === "tilt" ? Tilt : Classic;
  useLayoutEffect(() => { signals.currentTime.set(time); }, [signals, time]);
  useLayoutEffect(() => {
    const shadow = host.current.shadowRoot ?? host.current.attachShadow({ mode: "open" });
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(utilities);
    shadow.adoptedStyleSheets = [sheet];
    setSurface({ shadow, animationRoot: motionStyleRoot(shadow) });
    return () => { shadow.adoptedStyleSheets = []; };
  }, []);
  return <div ref={host} data-folia-classic={style === "classic" || undefined} data-folia-tilt={style === "tilt" || undefined}
    style={{ width: "100%", height: "100%", background: theme.backgroundColor, fontSynthesisStyle: "auto" }}>
    {surface && createPortal(
      <I18nextProvider i18n={i18n}>
        <MotionStyleRootContext.Provider value={surface.animationRoot}>
          <HostBackgroundContext.Provider value={LatentBackground}>
            <Renderer {...signals} {...settings} lines={lines} currentLineIndex={index} theme={theme}
              isPreviewMode isPlayerChromeHidden paused={paused} />
          </HostBackgroundContext.Provider>
        </MotionStyleRootContext.Provider>
      </I18nextProvider>, surface.shadow)}
  </div>;
}
