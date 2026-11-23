import { useEffect, useState } from "react";
import type { BibleBook, BibleVerse } from "../../shared/ipc/bible";
import { newSlide } from "../presentations/PresentationEditor";

const key = (verse: BibleVerse) => `${verse.book} ${verse.chapter}:${verse.number}`;
const reference = (verse: BibleVerse) => `${verse.bookName} ${verse.chapter}:${verse.number}`;

export function BiblePage({ openPresentation }: { openPresentation: (id: string) => void }) {
  const studio = window.studio;
  const [books, setBooks] = useState<BibleBook[]>([]);
  const [book, setBook] = useState("GEN");
  const [chapter, setChapter] = useState(1);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [verses, setVerses] = useState<BibleVerse[]>([]);
  const [chosen, setChosen] = useState<string[]>([]);
  const [group, setGroup] = useState(1);
  const [showReference, setShowReference] = useState(true);
  const [status, setStatus] = useState("");

  useEffect(() => {
    void studio?.bible.books().then((result) => {
      if (result.ok) setBooks(result.value);
      else setStatus("Não foi possível carregar a edição offline.");
    }).catch(() => setStatus("Não foi possível carregar a edição offline."));
  }, [studio]);
  useEffect(() => {
    let active = true;
    const request = search ? studio?.bible.search(search) : studio?.bible.chapter(book, chapter);
    void request?.then((result) => {
      if (!active) return;
      if (result.ok) { setVerses(result.value); setChosen([]); setStatus(""); }
      else setStatus("Não foi possível consultar a passagem.");
    }).catch(() => { if (active) setStatus("Não foi possível consultar a passagem."); });
    return () => { active = false; };
  }, [studio, book, chapter, search]);

  const selected = verses.filter((verse) => chosen.includes(key(verse)));
  async function publish(live: boolean) {
    if (!selected.length) return;
    const slides = [];
    for (let index = 0; index < selected.length; index += group) {
      const chunk = selected.slice(index, index + group);
      const text = chunk.map((verse) => showReference ? `${reference(verse)}\n${verse.text}` : verse.text).join("\n\n");
      slides.push({ ...newSlide(), size: group > 1 ? 44 : 58, text: `${text}\n\nBLIVRE` });
    }
    try {
      const saved = await studio?.presentations.save({
        version: 1, id: crypto.randomUUID(), title: `${reference(selected[0])} · BLIVRE`,
        mode: "manual", interval: 5000, slides,
      });
      if (!saved?.ok) throw new Error();
      if (live && !(await studio?.projection.start(saved.value.id, 0))?.ok) {
        setStatus("Os slides foram salvos, mas não foi possível iniciar a projeção.");
        return;
      }
      openPresentation(saved.value.id);
    } catch {
      setStatus("Não foi possível gerar os slides da passagem.");
    }
  }

  return <section className="studio-page">
    <header className="studio-heading"><h1>Bíblia</h1><span>BLIVRE · Offline</span></header>
    <div className="presentation-editor">
      <form className="studio-actions" onSubmit={(event) => { event.preventDefault(); setSearch(query.trim()); }}>
        <label>Palavra, expressão ou referência <input value={query} maxLength={120}
          placeholder="João 3:16" onChange={(event) => setQuery(event.target.value)} /></label>
        <button type="submit">Pesquisar</button>
        {search && <button type="button" onClick={() => { setQuery(""); setSearch(""); }}>Voltar ao capítulo</button>}
      </form>
      <div className="studio-fields">
        <label>Livro <select value={book} onChange={(event) => { setBook(event.target.value); setChapter(1); setSearch(""); }}>
          {books.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select></label>
        <label>Capítulo <select value={chapter} onChange={(event) => { setChapter(Number(event.target.value)); setSearch(""); }}>
          {books.find((item) => item.id === book)?.chapters.map((item) => <option key={item}>{item}</option>)}
        </select></label>
        <label>Versículos por slide <select value={group} onChange={(event) => setGroup(Number(event.target.value))}>
          {[1, 2, 3, 4].map((item) => <option key={item}>{item}</option>)}
        </select></label>
        <label><input type="checkbox" checked={showReference} onChange={(event) => setShowReference(event.target.checked)} /> Incluir referências</label>
      </div>
      <div className="studio-actions">
        <button disabled={!verses.length} onClick={() => setChosen(verses.map(key))}>Selecionar todos os resultados</button>
        <button disabled={!selected.length} onClick={() => void studio?.storage.copyReference(selected.map(reference).join("; ")).then(
          (result) => setStatus(result.ok ? "Referências copiadas." : "Não foi possível copiar as referências."),
          () => setStatus("Não foi possível copiar as referências."))}>Copiar referências</button>
        <button disabled={!selected.length} onClick={() => void publish(false)}>Gerar slides editáveis</button>
        <button disabled={!selected.length} onClick={() => void publish(true)}>Projetar seleção</button>
      </div>
      <div className="bible-verses">{verses.map((verse) => <label key={key(verse)}>
        <input type="checkbox" checked={chosen.includes(key(verse))} onChange={(event) =>
          setChosen((list) => event.target.checked ? [...list, key(verse)] : list.filter((item) => item !== key(verse)))} />
        <span><strong>{reference(verse)}</strong> · {verse.text}</span>
      </label>)}</div>
      {!verses.length && search && <p>Nenhum resultado nesta edição.</p>}
      <p role="status">{status}</p>
      <small>Bíblia Livre, edição de fevereiro de 2018. © Diego Santos, Mario Sérgio e Marco Teles. CC BY 4.0 · fonte eBible.org.</small>
    </div>
  </section>;
}
