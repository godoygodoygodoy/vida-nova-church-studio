import { useLayoutEffect, useMemo, useRef, useState, Suspense } from "react";
import { createPortal } from "react-dom";
import { motionValue } from "framer-motion";
import still from "../../folia-source/src/components/visualizer/still/entry";
import utilities from "./stillUtilities.css?inline";

const defaultTheme = {
  name: "VNCS", backgroundColor: "#000000", primaryColor: "#ffffff",
  accentColor: "#a300e6", secondaryColor: "#dfc5ff", fontStyle: "sans", animationIntensity: "normal",
};

export default function StillRenderer({ lines, index, tuning, colors }) {
  const primary = colors?.primaryColor;
  const secondary = colors?.secondaryColor;
  const theme = useMemo(() => ({
    ...defaultTheme,
    primaryColor: primary ?? defaultTheme.primaryColor,
    secondaryColor: secondary ?? defaultTheme.secondaryColor,
  }), [primary, secondary]);
  const host = useRef(null);
  const [root, setRoot] = useState(null);
  const signals = useMemo(() => ({
    currentTime: motionValue(0), audioPower: motionValue(0),
    audioBands: { bass: motionValue(0), lowMid: motionValue(0), mid: motionValue(0), vocal: motionValue(0), treble: motionValue(0) },
  }), []);
  useLayoutEffect(() => {
    const shadow = host.current.shadowRoot ?? host.current.attachShadow({ mode: "open" });
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(utilities);
    shadow.adoptedStyleSheets = [sheet];
    setRoot(shadow);
    return () => { shadow.adoptedStyleSheets = []; };
  }, []);
  return <div ref={host} data-folia-still style={{ width: "100%", height: "100%", background: theme.backgroundColor }}>
    {root && createPortal(<Suspense fallback={null}>
      {still.render({
        ...signals, lines, theme, currentLineIndex: index, isPreviewMode: true,
        lyricsFontScale: tuning?.lyricsFontScale,
        subtitleFontScale: tuning?.subtitleFontScale,
        hideTranslationSubtitle: tuning?.hideTranslationSubtitle,
      })}
    </Suspense>, root)}
  </div>;
}
