import { StudioSelect } from "../../components/OptionPicker";
import { useConfirmation } from "../../components/Confirmation";
import { useEffect, useState } from "react";
import type { Song, SongMatch, SongSection, SongSlideTiming } from "../../shared/ipc/services";
import type { PresentationRecord } from "../../shared/ipc/presentations";
import { newSlide } from "../presentations/PresentationEditor";
import { moveSongSlide, splitLyricsIntoSlides } from "./lyrics-format";

const sectionNames = ["Introdução", "Verso", "Pré-refrão", "Refrão", "Ponte", "Encerramento"];
const freshSong = (): Song => ({
  id: crypto.randomUUID(), title: "", artist: "", composer: "", key: "", notes: "",
  mode: "manual", interval: 5000, sections: [{ id: crypto.randomUUID(), name: "Letra", slides: [""] }],
});
const duplicateSection = (section: SongSection) => ({ ...section, id: crypto.randomUUID(), slides: [...section.slides] });
const fold = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function SongsPage({ openPresentation }: { openPresentation: (id: string) => void }) {
  const confirm = useConfirmation();
  const studio = window.studio;
  const [view, setView] = useState<"local" | "online" | "editor" | "use">("local");
  const [songs, setSongs] = useState<Song[]>([]);
  const [draft, setDraft] = useState<Song>();
  const [query, setQuery] = useState("");
  const [online, setOnline] = useState("");
  const [results, setResults] = useState<SongMatch[]>();
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState("");
  const [presentations, setPresentations] = useState<PresentationRecord[]>([]);
  const [target, setTarget] = useState("");
  const [lyricsInput, setLyricsInput] = useState("");
  const [linesPerSlide, setLinesPerSlide] = useState<2 | 4>(4);

  useEffect(() => {
    void studio?.songs.list().then((result) => {
      if (result.ok) setSongs(result.value);
      else setStatus("Não foi possível carregar a biblioteca.");
    }).catch(() => setStatus("Não foi possível carregar a biblioteca."));
    void studio?.presentations.list().then((result) => {
      if (result.ok) setPresentations(result.value);
    }).catch(() => setStatus("Não foi possível carregar as apresentações."));
  }, [studio]);

  async function save() {
    if (!draft?.title.trim()) return;
    setPending(true);
    try {
      const result = await studio?.songs.save(draft);
      if (!result?.ok) throw new Error();
      setDraft(result.value);
      setSongs((list) => [result.value, ...list.filter((item) => item.id !== result.value.id)]);
      setStatus(saved ? "Alterações salvas com sucesso! Posso ouvir um amém?" :
        "Música adicionada à biblioteca! Eita glórias! Vamos louvar ao Senhor!!");
    } catch { setStatus("Não foi possível salvar a música. Confira os campos e o limite de 250 slides."); }
    finally { setPending(false); }
  }

  async function search() {
    if (online.trim().length < 2) return;
    setPending(true);
    setResults(undefined);
    setStatus("Consultando MusicBrainz…");
    try {
      const result = await studio?.songs.searchOnline(online);
      if (!result?.ok) throw new Error(result?.message ?? "Não foi possível consultar o MusicBrainz.");
      setResults(result.value);
      setStatus(result.value.length ? "" : "Nenhuma gravação encontrada.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Falha ao consultar o MusicBrainz.");
    } finally { setPending(false); }
  }

  async function searchGoogle() {
    if (online.trim().length < 2) return;
    setPending(true);
    try {
      const result = await studio?.songs.searchGoogle(online);
      if (!result?.ok) throw new Error("Não foi possível abrir a pesquisa do Google.");
      setStatus("Pesquisa aberta no navegador.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Falha ao abrir o Google.");
    } finally { setPending(false); }
  }

  async function useSong(song: Song, live: boolean) {
    try {
      if (live) {
        if (!(await studio?.projection.startSong(song.id, 0))?.ok) throw new Error();
        setStatus("Música em operação.");
      } else {
        const base = presentations.find((item) => item.id === target);
        const slides = song.sections.flatMap((section) => section.slides.map((text, position) =>
          ({ ...newSlide(), text, section: section.name, size: 68,
            advance: section.timing?.[position]?.advance ?? "inherit" as const,
            duration: section.timing?.[position]?.duration ?? song.interval })));
        const result = await studio?.presentations.save(base
          ? { ...base, slides: [...base.slides, ...slides] }
          : { version: 1, id: crypto.randomUUID(), title: song.title, mode: song.mode, interval: song.interval, slides });
        if (!result?.ok) throw new Error();
        openPresentation(result.value.id);
      }
    } catch { setStatus("Não foi possível usar a música. Confira se ela tem slides salvos."); }
  }

  function addSection(name: string) {
    if (!draft) return;
    setDraft({ ...draft, sections: [...draft.sections, { id: crypto.randomUUID(), name, slides: [""] }] });
  }
  function organizeLyrics() {
    if (!draft) return;
    const slides = splitLyricsIntoSlides(lyricsInput, linesPerSlide);
    if (!slides.length) { setStatus("Digite ou cole a letra antes de organizar."); return; }
    setDraft({ ...draft, sections: [{ id: crypto.randomUUID(), name: "Letra", slides }] });
    setStatus(`${slides.length} partes de letra organizadas em slides.`);
  }
  function updateSection(index: number, change: (section: SongSection) => SongSection) {
    if (draft) setDraft({ ...draft, sections: draft.sections.map((item, i) => index === i ? change(item) : item) });
  }
  function move(index: number, change: number) {
    if (!draft || !draft.sections[index + change]) return;
    const sections = [...draft.sections];
    [sections[index], sections[index + change]] = [sections[index + change], sections[index]];
    setDraft({ ...draft, sections });
  }
  function patchTiming(sectionIndex: number, slideIndex: number, fields: Partial<SongSlideTiming>) {
    updateSection(sectionIndex, (section) => ({ ...section, timing: section.slides.map((_, position) => {
      const current = section.timing?.[position];
      return position === slideIndex ? { advance: "inherit", duration: draft?.interval ?? 5000, ...current, ...fields } : current ?? null;
    }) }));
  }

  const saved = songs.find((item) => item.id === draft?.id);
  return <section className="studio-page">
    <header className="studio-heading"><h1>Biblioteca de músicas</h1>
      <button onClick={() => { setDraft(freshSong()); setLyricsInput(""); setView("editor"); }}>Nova música</button></header>
    <nav className="studio-actions song-view-picker" aria-label="Áreas da biblioteca">
      <button aria-pressed={view === "local"} onClick={() => setView("local")}>Biblioteca local</button>
      <button aria-pressed={view === "online"} onClick={() => setView("online")}>Pesquisa online</button>
      <button disabled={!draft} aria-pressed={view === "editor"} onClick={() => setView("editor")}>Editor</button>
      <button disabled={!saved?.sections.some((section) => section.slides.length)} aria-pressed={view === "use"} onClick={() => setView("use")}>Usar música</button>
    </nav>
    <div className="song-workspace">
      {view === "local" && <section className="studio-catalog" aria-label="Músicas locais">
        <label>Pesquisar na biblioteca <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
        {songs.filter((item) => fold([item.title, item.artist, ...item.sections.flatMap((part) => part.slides)].join(" ")).includes(fold(query)))
          .map((item) => <button key={item.id} aria-pressed={item.id === draft?.id} onClick={() => { setDraft(item); setView("editor"); setLyricsInput(item.sections.flatMap((part) => part.slides).join("\n\n")); }}>{item.title}</button>)}
      </section>}
      {view === "online" && <section className="studio-catalog" aria-label="Pesquisa de metadados">
        <form className="studio-catalog" onSubmit={(event) => { event.preventDefault(); void search(); }}>
          <label>Título ou artista online <input value={online} maxLength={120} onChange={(event) => setOnline(event.target.value)} /></label>
          <div className="studio-actions">
            <button type="submit" disabled={pending || online.trim().length < 2}>Pesquisar MusicBrainz</button>
            <button type="button" disabled={pending || online.trim().length < 2} onClick={() => void searchGoogle()}>
              Pesquisar no Google
            </button>
          </div>
          <small>MusicBrainz fornece metadados para uso não comercial. Pesquisa por trecho e importação de letras aguardam autorização de um provedor como SongSelect/CCLI ou Musixmatch.</small>
        </form>
        {results?.map((result) => <button key={result.id} onClick={() => {
          const existing = songs.find((item) => item.source?.id === result.id);
          setDraft(existing ?? { ...freshSong(), title: result.title, artist: result.artist, source: { provider: "MusicBrainz", id: result.id } });
          setStatus(existing ? "Música já importada." : "Confira os metadados antes de salvar.");
        }}>{result.title} · {result.artist || "Artista não informado"}</button>)}
      </section>}
      {view === "editor" && draft && <div className="presentation-editor">
        <div className="studio-fields">
          {([["title", "Título", 120], ["artist", "Artista ou ministério", 120], ["composer", "Compositor", 120], ["key", "Tom", 24]] as const)
            .map(([name, label, limit]) => <label key={name}>{label}<input value={draft[name]} maxLength={limit}
              onChange={(event) => setDraft({ ...draft, [name]: event.target.value })} /></label>)}
          <StudioSelect label="Avanço" value={draft.mode} onChange={(value) => setDraft({ ...draft, mode: value as Song["mode"] })}>
            <option value="manual">Manual</option><option value="automatic">Automático</option><option value="custom">Personalizado</option>
          </StudioSelect>
          <label>Intervalo (ms) <input type="number" min={500} max={3600000} value={draft.interval} onChange={(event) => {
            if (event.target.validity.valid && event.target.value) setDraft({ ...draft, interval: Number(event.target.value) });
          }} /></label>
        </div>
        <label>Observações <textarea value={draft.notes} maxLength={4000} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} /></label>
        {draft.source && <small>Metadados de {draft.source.provider} · {draft.source.id}</small>}
        <section className="song-lyrics-composer">
          <div><span className="section-overline">EDITOR DE LETRAS</span><h2>Digite ou cole a letra</h2><p>Separe as partes com uma linha em branco. Depois organize cada parte em um slide e ajuste os versos manualmente.</p></div>
          <textarea aria-label="Letra completa da música" rows={9} maxLength={250000} placeholder={"Digite ou cole aqui a letra da música...\n\nVerso\n\nRefrão"} value={lyricsInput} onChange={(event) => setLyricsInput(event.target.value)} />
          <div className="studio-actions"><StudioSelect label="Quebra automática" value={linesPerSlide} onChange={(value) => setLinesPerSlide(Number(value) as 2 | 4)}><option value={2}>A cada 2 linhas</option><option value={4}>A cada 4 linhas</option></StudioSelect><button type="button" onClick={organizeLyrics}>Organizar letra em slides</button><button type="button" onClick={() => setLyricsInput("")}>Limpar campo</button></div>
        </section>
        <h2>Seções e slides</h2>
        <div className="song-section-presets">{sectionNames.map((name) => <button type="button" key={name} onClick={() => addSection(name)}>+ {name}</button>)}</div>
        {draft.sections.map((section, index) => <section key={section.id} className="studio-record">
          <label>Nome da seção <input list="song-sections" maxLength={120} value={section.name}
            onChange={(event) => updateSection(index, (item) => ({ ...item, name: event.target.value }))} /></label>
          {section.slides.map((text, slideIndex) => <div className="studio-record" key={slideIndex}>
            <label>Letra do slide {slideIndex + 1}<textarea maxLength={10000} value={text} onChange={(event) =>
              updateSection(index, (item) => ({ ...item, slides: item.slides.map((value, position) => position === slideIndex ? event.target.value : value) }))} /></label>
            {draft.mode !== "manual" && <div className="studio-fields">
              <StudioSelect label="Avanço do slide" value={section.timing?.[slideIndex]?.advance ?? "inherit"} onChange={(value) =>
                patchTiming(index, slideIndex, { advance: value as SongSlideTiming["advance"] })}>
                <option value="inherit">Herdar</option><option value="manual">Manual (personalizado)</option><option value="automatic">Intervalo próprio</option>
              </StudioSelect>
              <label>Intervalo próprio (ms) <input type="number" min={500} max={3600000}
                value={section.timing?.[slideIndex]?.duration ?? draft.interval} onChange={(event) => {
                  if (event.target.validity.valid && event.target.value) patchTiming(index, slideIndex, { duration: Number(event.target.value) });
                }} /></label>
            </div>}
            <div className="studio-actions">
              <button disabled={slideIndex === 0} onClick={() => updateSection(index, (item) => moveSongSlide(item, slideIndex, -1))}>Mover slide para cima</button>
              <button disabled={slideIndex === section.slides.length - 1} onClick={() => updateSection(index, (item) => moveSongSlide(item, slideIndex, 1))}>Mover slide para baixo</button>
              <button onClick={() => updateSection(index, (item) => ({ ...item, slides: item.slides.filter((_, position) => position !== slideIndex), timing: item.timing?.filter((_, position) => position !== slideIndex) }))}>Remover slide</button>
            </div>
          </div>)}
          <div className="studio-actions">
            <button onClick={() => updateSection(index, (item) => ({ ...item, slides: [...item.slides, ""] }))}>Adicionar slide</button>
            <button disabled={!index} onClick={() => move(index, -1)}>Mover antes</button>
            <button disabled={index === draft.sections.length - 1} onClick={() => move(index, 1)}>Mover depois</button>
            <button onClick={() => setDraft({ ...draft, sections: [...draft.sections.slice(0, index + 1), duplicateSection(section), ...draft.sections.slice(index + 1)] })}>Duplicar seção</button>
            <button onClick={() => setDraft({ ...draft, sections: draft.sections.filter((item) => item.id !== section.id) })}>Remover seção</button>
          </div>
        </section>)}
        <datalist id="song-sections">{sectionNames.map((name) => <option key={name} value={name} />)}</datalist>
        <div className="studio-actions">
          <button onClick={() => setDraft({ ...draft, sections: [...draft.sections,
            { id: crypto.randomUUID(), name: draft.sections.length ? "Verso" : "Introdução", slides: [""] }] })}>Adicionar seção</button>
          <button disabled={pending || !draft.title.trim()} onClick={() => void save()}>Salvar música</button>
          {saved && <>
            <button onClick={() => setDraft({ ...saved, id: crypto.randomUUID(), title: `${saved.title.slice(0, 111)} — cópia`, source: undefined, sections: saved.sections.map(duplicateSection) })}>Duplicar música</button>
            <button onClick={async () => {
              if (!await confirm("Excluir esta música?")) return;
              void studio?.songs.remove(saved.id).then((result) => {
                if (!result.ok || !result.value) throw new Error();
                setSongs((list) => list.filter((item) => item.id !== saved.id)); setDraft(undefined); setView("local");
              }).catch(() => setStatus("Não foi possível excluir. Verifique se a música está em um culto."));
            }}>Excluir música</button>
          </>}
        </div>
      </div>}
      {view === "use" && saved && <section className="presentation-editor">
        <h2>{saved.title}</h2>
        <div className="studio-actions">
          <button onClick={() => void useSong(saved, true)}>Projetar música salva</button>
          <StudioSelect label="Apresentação" value={target} onChange={(value) => setTarget(value)}>
            <option value="">Nova apresentação</option>{presentations.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
          </StudioSelect>
          <button onClick={() => void useSong(saved, false)}>Adicionar slides da música</button>
        </div>
      </section>}
    </div>
    <p role="status">{status}</p>
  </section>;
}
