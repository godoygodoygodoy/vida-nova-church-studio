import type { Presentation } from "../../shared/ipc/presentations";

const prefix = "vncs.presentation.draft.";

export function saveDraft(document: Presentation) {
  try {
    localStorage.setItem(prefix + document.id, JSON.stringify(document));
    return true;
  } catch {
    return false;
  }
}

export function removeDraft(id: string, saved?: Presentation) {
  try {
    const key = prefix + id;
    if (!saved || localStorage.getItem(key) === JSON.stringify(saved)) localStorage.removeItem(key);
  } catch {
    // SQLite remains the authoritative store if local draft storage is disabled.
  }
}

export function readDrafts(): Presentation[] {
  try {
    return Object.keys(localStorage).filter((key) => key.startsWith(prefix)).flatMap((key) => {
      try {
        const draft = JSON.parse(localStorage.getItem(key) ?? "null");
        return draft?.version === 1 && key === prefix + draft.id && typeof draft.title === "string" &&
          Array.isArray(draft.slides) ? [draft as Presentation] : [];
      } catch {
        return [];
      }
    });
  } catch {
    return [];
  }
}
