import { useEffect, useState } from "react";
import type { LyricsOutputApi, LyricsSnapshot } from "../../shared/ipc/lyrics";

export function mergeLyricsSnapshot(current: LyricsSnapshot | undefined, snapshot: LyricsSnapshot): LyricsSnapshot {
  if (current && snapshot.sequence <= current.sequence) return current;
  if (current?.active && snapshot.active?.id === current.active.id) {
    return { ...snapshot, active: { ...snapshot.active, document: current.active.document } };
  }
  return snapshot;
}

export function useLyricsSession(api?: LyricsOutputApi) {
  const [state, setState] = useState<LyricsSnapshot>();
  useEffect(() => {
    let active = true;
    const receive = (snapshot: LyricsSnapshot) => {
      if (active) setState((current) => mergeLyricsSnapshot(current, snapshot));
    };
    const unsubscribe = api?.subscribe(receive);
    void api?.state().then((result) => { if (result.ok) receive(result.value); }).catch(console.error);
    return () => { active = false; unsubscribe?.(); };
  }, [api]);
  return state?.active;
}
