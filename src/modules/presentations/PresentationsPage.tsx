import { useConfirmation } from "../../components/Confirmation";
import { useEffect, useRef, useState } from "react";
import type { Presentation, PresentationRecord } from "../../shared/ipc/presentations";
import { newSlide, PresentationEditor } from "./PresentationEditor";
import { readDrafts, removeDraft, saveDraft } from "./drafts";
import { useProjection } from "../projection/LiveOutput";
import "./presentations.css";

let queuedWrite: Promise<unknown> = Promise.resolve();
const pendingByDocument = new Map<string, symbol>();

export function PresentationsPage({ initialId, initialMotion = false }: { initialId?: string; initialMotion?: boolean }) {
  const confirm = useConfirmation();
  const [records, setRecords] = useState<PresentationRecord[]>([]);
  const [drafts, setDrafts] = useState(readDrafts);
  const [document, setDocument] = useState<Presentation | null>(null);
  const [index, setIndex] = useState(0);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [failed, setFailed] = useState(false);
  const [motionMode, setMotionMode] = useState(initialMotion);
  const revision = useRef(0);
  const projection = useProjection(window.studio?.projection);
  const picker = useRef<HTMLInputElement>(null);
  useEffect(() => { setMotionMode(initialMotion); }, [initialMotion]);

  useEffect(() => {
    let active = true;
    void queuedWrite.then(async () => {
      try {
        const result = await window.studio?.presentations.list();
        if (!result?.ok) throw new Error();
        if (active) {
          setRecords(result.value);
          setDrafts(readDrafts());
          if (initialId) setDocument(result.value.find((item) => item.id === initialId) ?? null);
        }
      } catch {
        if (active) setStatus("Não foi possível carregar as apresentações.");
      }
    });
    return () => { active = false; };
  }, [initialId]);

  function save(next: Presentation) {
    setDocument(next);
    const sequence = ++revision.current;
    setFailed(false);
    const recoverable = saveDraft(next);
    setDrafts(readDrafts());
    if (!next.title.trim()) {
      pendingByDocument.delete(next.id);
      setStatus("Informe o título para salvar.");
      return;
    }
    setStatus("Salvando…");
    const token = Symbol();
    pendingByDocument.set(next.id, token);
    const write = async () => {
      if (pendingByDocument.get(next.id) !== token) return;
      try {
        const result = await window.studio?.presentations.save(next);
        if (!result?.ok) throw new Error();
        removeDraft(next.id, next);
        setDrafts(readDrafts());
        setRecords((list) => [result.value, ...list.filter((item) => item.id !== next.id)]);
        if (sequence === revision.current) setStatus("Alterações salvas com sucesso! Posso ouvir um amém?");
      } catch {
        if (sequence === revision.current) {
          setFailed(true);
          setStatus(recoverable ? "Falha ao salvar. O rascunho está disponível para recuperação." :
            "Falha ao salvar a apresentação e o rascunho. Tente novamente antes de fechar.");
        }
      } finally {
        if (pendingByDocument.get(next.id) === token) pendingByDocument.delete(next.id);
      }
    };
    queuedWrite = queuedWrite.then(write);
  }

  function create() {
    setIndex(0);
    save({ id: crypto.randomUUID(), version: 1, title: "Nova apresentação", mode: "manual", interval: 5000, slides: [newSlide()] });
  }

  async function remove(id: string) {
    if (!await confirm("Excluir esta apresentação?")) return;
    try {
      await queuedWrite;
      const result = await window.studio?.presentations.remove(id);
      if (!result?.ok || !result.value) throw new Error();
      setRecords((list) => list.filter((item) => item.id !== id));
      removeDraft(id);
      setDrafts(readDrafts());
      if (document?.id === id) setDocument(null);
      setStatus("Apresentação excluída");
    } catch {
      setStatus("Não foi possível excluir a apresentação. Verifique se ela está em um culto.");
    }
  }

  async function project() {
    if (!document || failed || !document.slides[index] || !document.title.trim()) return;
    try {
      await queuedWrite;
      const saved = await window.studio?.presentations.list();
      const persisted = saved?.ok && saved.value.find((item) => item.id === document.id);
      if (!persisted || persisted.title !== document.title.trim() ||
          persisted.mode !== document.mode || persisted.interval !== document.interval ||
          JSON.stringify(persisted.slides) !== JSON.stringify(document.slides)) throw new Error();
      const result = await window.studio?.projection.start(document.id, index);
      if (!result?.ok) throw new Error();
      setStatus("Apresentação em operação. Use os controles ao vivo para abrir as saídas.");
    } catch {
      setStatus("Não foi possível iniciar a apresentação.");
    }
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!projection || event.repeat || event.altKey || event.ctrlKey || event.metaKey ||
          (event.target instanceof HTMLElement && event.target.closest("input, textarea, select, [contenteditable]"))) return;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if (key === projection.shortcuts.start && document) {
        event.preventDefault();
        void project();
      } else if (key === projection.shortcuts.selectContent) {
        event.preventDefault();
        picker.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return <section className="studio-page">
    <header className="studio-heading"><h1>{motionMode ? "Motion Studio" : "Apresentações"}</h1><div className="studio-actions">
      <button aria-pressed={!motionMode} onClick={() => setMotionMode(false)}>Light</button>
      <button aria-pressed={motionMode} onClick={() => setMotionMode(true)}>Motion</button>
      <button onClick={create}>Nova apresentação</button>
      {document && <button disabled={failed || !document.title.trim() || !document.slides[index]} className="studio-action-primary" onClick={() => void project()}>Apresentar ao vivo</button>}
    </div></header>
    <div className="studio-workspace">
      <aside className="studio-catalog">
        <label>Pesquisar <input ref={picker} type="search" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
        {drafts.filter((item) => !pendingByDocument.has(item.id)).map((draft) =>
          <div key={draft.id} className="studio-record">
            <button onClick={() => { setDocument(draft); setIndex(0); setFailed(true); setStatus("Revise o rascunho e salve para confirmar."); }}>
              Recuperar rascunho · {draft.title || "Sem título"}
            </button>
            <button onClick={async () => {
              if (!await confirm("Descartar este rascunho? A versão salva permanecerá disponível.")) return;
              removeDraft(draft.id);
              setDrafts(readDrafts());
              if (document?.id === draft.id) setDocument(records.find((item) => item.id === draft.id) ?? null);
              setFailed(false);
              setStatus("Rascunho descartado.");
            }}>Descartar rascunho</button>
          </div>
        )}
        {records.filter((item) => item.title.toLocaleLowerCase().includes(query.toLocaleLowerCase())).map((item) =>
          <div key={item.id} className="studio-record">
            <button aria-pressed={document?.id === item.id} onClick={() => { setDocument(item); setIndex(0); setFailed(false); setStatus(""); }}>{item.title}</button>
            <div className="studio-actions">
              <button onClick={() => {
                setIndex(0);
                save({ ...item, id: crypto.randomUUID(), title: `${item.title.slice(0, 111)} — cópia`,
                  slides: item.slides.map((slide) => ({ ...slide, id: crypto.randomUUID() })) });
              }}>Duplicar</button>
              <button onClick={() => void remove(item.id)}>Excluir</button>
            </div>
          </div>
        )}
      </aside>
      {document ? <PresentationEditor document={document} index={index} select={setIndex} change={save} motionMode={motionMode} />
        : <p>Selecione uma apresentação ou crie uma nova.</p>}
    </div>
    <p role="status">{status}</p>
    {failed && document && <button onClick={() => save(document)}>Tentar salvar novamente</button>}
  </section>;
}
