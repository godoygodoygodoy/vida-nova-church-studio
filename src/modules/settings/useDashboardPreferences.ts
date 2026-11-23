import { useEffect, useState } from "react";
import type { PreferencesError, PreferencesResult, StudioApi } from "../../shared/ipc/preferences";

const errorMessages: Record<PreferencesError, string> = {
  INVALID_ARGUMENT: "O valor informado para a preferência é inválido.",
  FORBIDDEN: "Esta janela não tem acesso às preferências locais.",
  STORAGE_UNAVAILABLE: "Não foi possível acessar o armazenamento local. Tente novamente.",
  COMMUNICATION_FAILED: "Não foi possível comunicar com o aplicativo desktop. Tente novamente.",
};

async function request(operation: (studio: StudioApi) => Promise<PreferencesResult>): Promise<PreferencesResult> {
  const studio = window.studio;
  if (!studio) return { ok: false, code: "COMMUNICATION_FAILED" };
  try {
    return await operation(studio);
  } catch {
    return { ok: false, code: "COMMUNICATION_FAILED" };
  }
}

export function useDashboardPreferences() {
  const [showRecentActivity, setShowRecentActivity] = useState(true);
  const [readCount, setReadCount] = useState(0);
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState(true);
  const [message, setMessage] = useState<{ text: string; error: boolean }>();

  useEffect(() => {
    let active = true;
    void request((studio) => studio.preferences.getDashboard()).then((result) => {
      if (!active) return;
      if (result.ok) {
        setShowRecentActivity(result.value.showRecentActivity);
        setReady(true);
      } else {
        setMessage({ text: errorMessages[result.code], error: true });
      }
      setPending(false);
    });
    return () => { active = false; };
  }, [readCount]);

  async function save(value: boolean) {
    if (!ready || pending) return;
    setPending(true);
    setMessage(undefined);
    const result = await request((studio) =>
      studio.preferences.updateDashboard({ showRecentActivity: value }),
    );
    if (result.ok) {
      setShowRecentActivity(result.value.showRecentActivity);
      setMessage({ text: "Preferência salva neste computador.", error: false });
    } else {
      setMessage({ text: errorMessages[result.code], error: true });
    }
    setPending(false);
  }

  function retry() {
    setPending(true);
    setMessage(undefined);
    setReadCount((count) => count + 1);
  }

  return { showRecentActivity, ready, pending, message, save, retry };
}
