import { useId, useState, type ReactNode } from "react";

export function Hint({ text, children }: { text: string; children: (id: string) => ReactNode }) {
  const id = useId();
  const [dismissed, setDismissed] = useState(false);
  return <span className="vncs-hint" data-dismissed={dismissed || undefined}
    onPointerEnter={() => setDismissed(false)} onFocus={() => setDismissed(false)}
    onKeyDown={(event) => { if (event.key === "Escape") setDismissed(true); }}>
    {children(id)}
    <span id={id} role="tooltip">{text}</span>
  </span>;
}
