import { useEffect, useState } from "react";
import type { Appearance } from "../../shared/ipc/preferences";
import { defaultAppearance } from "./appearance";

const query = "(prefers-color-scheme: dark)";

export function useAppearance() {
  const [saved, setSaved] = useState(defaultAppearance);
  const [value, setValue] = useState(defaultAppearance);
  const [systemDark, setSystemDark] = useState(() => window.matchMedia(query).matches);
  const [busy, setBusy] = useState(Boolean(window.studio));
  const [message, setMessage] = useState<{ text: string; error: boolean }>();
  useEffect(() => {
    const preference = window.matchMedia(query);
    const update = () => setSystemDark(preference.matches);
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    let active = true;
    void window.studio?.preferences.getAppearance().then((result) => {
      if (!active) return;
      if (!result.ok) throw new Error();
      if (result.value) { setValue(result.value); setSaved(result.value); }
    }).catch(() => {
      if (active) setMessage({ text: "Não foi possível carregar a aparência salva.", error: true });
    }).finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, []);
  async function save() {
    setBusy(true);
    try {
      const result = await window.studio?.preferences.saveAppearance(value);
      if (!result?.ok || !result.value) throw new Error();
      setSaved(result.value);
      setMessage({ text: "Aparência salva neste computador.", error: false });
    } catch {
      setMessage({ text: "Não foi possível salvar a aparência.", error: true });
    } finally { setBusy(false); }
  }
  function preview(next: Appearance) { setValue(next); setMessage(undefined); }
  return { value, preview, save, busy, message, reset: () => preview(saved),
    dirty: JSON.stringify(saved) !== JSON.stringify(value),
    dark: value.mode === "dark" || (value.mode === "system" && systemDark) };
}
