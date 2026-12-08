import { createContext, useContext } from "react";
import { AnimatePresence as OriginalAnimatePresence } from "framer-motion";
export * from "framer-motion";

export const MotionStyleRootContext = createContext(undefined);

// Framer Motion still owns and inserts its original pop-layout rule. A
// constructable stylesheet keeps the rule inside the host's shadow root.
export function motionStyleRoot(shadow) {
  const sheets = new Map();
  return {
    appendChild(style) {
      const sheet = new CSSStyleSheet();
      sheets.set(style, sheet);
      Object.defineProperty(style, "sheet", { value: sheet, configurable: true });
      shadow.adoptedStyleSheets = [...shadow.adoptedStyleSheets, sheet];
    },
    contains: (style) => sheets.has(style),
    removeChild(style) {
      const sheet = sheets.get(style);
      sheets.delete(style);
      shadow.adoptedStyleSheets = shadow.adoptedStyleSheets.filter((entry) => entry !== sheet);
    },
  };
}

export function AnimatePresence(props) {
  const root = useContext(MotionStyleRootContext);
  return <OriginalAnimatePresence {...props} root={props.root ?? root} />;
}
