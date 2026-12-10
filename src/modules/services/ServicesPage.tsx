import { StudioSelect } from "../../components/OptionPicker";
import { useConfirmation } from "../../components/Confirmation";
import { useEffect, useState } from "react";
import type { Service, ServiceItem, Song } from "../../shared/ipc/services";
import type { PresentationRecord } from "../../shared/ipc/presentations";

const categories = ["Abertura", "Oração", "Louvor", "Avisos", "Oferta", "Pregação", "Leitura bíblica", "Encerramento", "Personalizado"];
const freshItem = (): ServiceItem => ({ id: crypto.randomUUID(), name: "Novo item", kind: "Personalizado", content: "none", contentId: null });
function freshService(): Service {
  const now = new Date();
  const date = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  return { id: crypto.randomUUID(), title: "", date, notes: "", items: [] };
}

export function ServicesPage({ openPresentation }: { openPresentation: (id: string) => void }) {
  const confirm = useConfirmation();
  const studio = window.studio;
  const [services, setServices] = useState<Service[]>([]);
  const [songs, setSongs] = useState<Song[]>([]);
  const [presentations, setPresentations] = useState<PresentationRecord[]>([]);
  const [draft, setDraft] = useState<Service>();
  const [running, setRunning] = useState<Service>();
  const [cursor, setCursor] = useState(0);
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!studio) return;
    void Promise.all([studio.services.list(), studio.songs.list(), studio.presentations.list()]).then(([a, b, c]) => {
      if (!a.ok || !b.ok || !c.ok) throw new Error();
      setServices(a.value); setSongs(b.value); setPresentations(c.value);
    }).catch(() => setStatus("Não foi possível carregar a programação e seus conteúdos."));
  }, [studio]);

  function change(index: number, fields: Partial<ServiceItem>) {
    if (draft) setDraft({ ...draft, items: draft.items.map((item, i) => i === index ? { ...item, ...fields } : item) });
  }
  function move(index: number, step: number) {
    if (!draft || !draft.items[index + step]) return;
    const items = [...draft.items];
    [items[index], items[index + step]] = [items[index + step], items[index]];
    setDraft({ ...draft, items });
  }
  async function save() {
    if (!draft) return;
    setSaving(true);
    try {
      const result = await studio?.services.save(draft);
      if (!result?.ok) throw new Error();
      setDraft(result.value);
      setServices((list) => [...list.filter((item) => item.id !== result.value.id), result.value]);
      setStatus("Programação salva.");
    } catch { setStatus("Não foi possível salvar. Verifique a data e as associações dos itens."); }
    finally { setSaving(false); }
  }
  async function take(index: number, service = running) {
    if (!service?.items[index]) return;
    const item = service.items[index];
    try {
      const result = item.content === "song" && item.contentId ?
        await studio?.projection.startSong(item.contentId, 0) : item.contentId ?
          await studio?.projection.start(item.contentId, 0) : await studio?.projection.command("stop");
      if (!result?.ok) throw new Error();
      setCursor(index);
      setStatus(`Em execução: ${item.name}`);
    } catch { setStatus("Não foi possível iniciar o item. Verifique se o conteúdo possui slides."); }
  }
  const saved = services.find((item) => item.id === draft?.id);
  const now = Date.now();
  const chronological = [...services].sort((a, b) => a.date.localeCompare(b.date));
  return <section className="studio-page">
    <header className="studio-heading"><h1>Cultos</h1><button onClick={() => setDraft(freshService())}>Novo culto</button></header>
    {running && <section className="presentation-editor">
      <h2>Em execução · {running.title}</h2>
      <div className="studio-actions">
        <button disabled={!cursor} onClick={() => void take(cursor - 1)}>Item anterior</button>
        <button disabled={cursor + 1 >= running.items.length} onClick={() => void take(cursor + 1)}>Próximo item</button>
        <button onClick={() => void studio?.projection.command("stop").then((result) => {
          if (!result.ok) throw new Error();
          setRunning(undefined); setStatus("Culto encerrado.");
        }).catch(() => setStatus("Falha ao encerrar a operação."))}>Encerrar culto</button>
      </div>
      <div className="studio-actions">{running.items.map((item, index) =>
        <button key={item.id} aria-pressed={cursor === index} onClick={() => void take(index)}>{item.name}</button>)}</div>
    </section>}
    <div className="studio-workspace">
      <aside className="studio-catalog">
        {[true, false].map((upcoming) => <section key={String(upcoming)} className="studio-catalog">
          <strong>{upcoming ? "Próximos cultos" : "Cultos anteriores"}</strong>
          {chronological.filter((item) => (Date.parse(item.date) >= now) === upcoming).map((item) =>
            <button key={item.id} aria-pressed={item.id === draft?.id} onClick={() => setDraft(item)}>
              {item.title} · {new Date(item.date).toLocaleString("pt-BR")}
            </button>)}
        </section>)}
      </aside>
      {draft ? <div className="presentation-editor">
        <div className="studio-fields">
          <label>Título do culto <input maxLength={120} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} /></label>
          <label>Data e horário <input type="datetime-local" value={draft.date} onChange={(event) => setDraft({ ...draft, date: event.target.value })} /></label>
        </div>
        <label>Observações <textarea value={draft.notes} maxLength={4000} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} /></label>
        <h2>Programação</h2>
        {draft.items.map((item, index) => <div key={item.id} className="studio-record">
          <div className="studio-fields">
            <label>Nome do item <input maxLength={120} value={item.name} onChange={(event) => change(index, { name: event.target.value })} /></label>
            <StudioSelect label="Tipo de item" value={item.kind} onChange={(value) => change(index, { kind: value })}>
              {categories.map((kind) => <option key={kind}>{kind}</option>)}
            </StudioSelect>
            <StudioSelect label="Conteúdo" value={item.content} onChange={(value) =>
              change(index, { content: value as ServiceItem["content"], contentId: null })}>
              <option value="none">Sem projeção</option><option value="song">Música</option>
              <option value="presentation">Apresentação</option><option value="bible">Passagem em slides</option>
            </StudioSelect>
            {item.content !== "none" && <StudioSelect label="Selecionar conteúdo" value={item.contentId ?? ""}
              onChange={(value) => change(index, { contentId: value || null })}>
              <option value="">Selecionar…</option>
              {(item.content === "song" ? songs : item.content === "bible" ?
                presentations.filter((presentation) => presentation.title.endsWith("· BLIVRE")) : presentations)
                .map((content) => <option key={content.id} value={content.id}>{content.title}</option>)}
            </StudioSelect>}
          </div>
          <div className="studio-actions">
            {item.contentId && item.content !== "song" && <button onClick={() => openPresentation(item.contentId!)}>Abrir slides</button>}
            <button disabled={!index} onClick={() => move(index, -1)}>Mover antes</button>
            <button disabled={index === draft.items.length - 1} onClick={() => move(index, 1)}>Mover depois</button>
            <button onClick={() => setDraft({ ...draft, items: [...draft.items.slice(0, index + 1),
              { ...item, id: crypto.randomUUID() }, ...draft.items.slice(index + 1)] })}>Duplicar item</button>
            <button onClick={() => setDraft({ ...draft, items: draft.items.filter((entry) => entry.id !== item.id) })}>Remover item</button>
          </div>
        </div>)}
        <div className="studio-actions">
          <button onClick={() => setDraft({ ...draft, items: [...draft.items, freshItem()] })}>Adicionar item</button>
          <button disabled={!draft.title.trim() || !draft.date || saving} onClick={() => void save()}>Salvar culto</button>
          {saved && <>
            <button disabled={!saved.items.length} onClick={() => { setRunning(saved); setCursor(0); void take(0, saved); }}>Iniciar programação salva</button>
            <button onClick={() => setDraft({ ...saved, id: crypto.randomUUID(), title: `${saved.title.slice(0, 111)} — cópia`,
              items: saved.items.map((item) => ({ ...item, id: crypto.randomUUID() })) })}>Duplicar culto</button>
            <button onClick={async () => {
              if (!await confirm("Excluir esta programação?")) return;
              void studio?.services.remove(saved.id).then((result) => {
                if (!result.ok || !result.value) throw new Error();
                setServices((list) => list.filter((item) => item.id !== saved.id)); setDraft(undefined);
              }).catch(() => setStatus("Não foi possível excluir o culto."));
            }}>Excluir culto</button>
          </>}
        </div>
      </div> : <p>Selecione ou cadastre uma programação.</p>}
    </div>
    <p role="status">{status}</p>
  </section>;
}
