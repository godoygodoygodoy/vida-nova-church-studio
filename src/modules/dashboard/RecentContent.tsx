import { useEffect, useState } from "react";
import type { PresentationRecord } from "../../shared/ipc/presentations";
import type { Service, SongRecord } from "../../shared/ipc/services";

export function RecentContent({ openPresentation, openSongs, openServices }: {
  openPresentation: (id: string) => void; openSongs: () => void; openServices: () => void;
}) {
  const [content, setContent] = useState<{ presentations: PresentationRecord[]; songs: SongRecord[]; services: Service[] }>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    const studio = window.studio;
    if (!studio) return;
    void Promise.all([studio.presentations.list(), studio.songs.list(), studio.services.list()]).then(([a, b, c]) => {
      if (!a.ok || !b.ok || !c.ok) throw new Error();
      if (active) setContent({ presentations: a.value.slice(0, 5), songs: b.value.filter((song) => song.usedAt)
        .sort((left, right) => (right.usedAt ?? "").localeCompare(left.usedAt ?? "")).slice(0, 5),
        services: c.value.filter((service) => Date.parse(service.date) >= Date.now()).slice(0, 5) });
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, []);
  if (failed) return <p role="alert">Não foi possível carregar a atividade local.</p>;
  if (!content) return <p role="status">Carregando atividade local…</p>;
  return <div className="studio-page studio-fields">
    <section className="studio-catalog"><strong>Apresentações recentes</strong>
      {content.presentations.length ? content.presentations.map((item) =>
        <button key={item.id} onClick={() => openPresentation(item.id)}>{item.title}</button>) : <span>Nenhuma apresentação.</span>}
    </section>
    <section className="studio-catalog"><strong>Músicas usadas</strong>
      {content.songs.length ? content.songs.map((item) => <span key={item.id}>{item.title}</span>) : <span>Nenhuma música projetada.</span>}
      <button onClick={openSongs}>Abrir biblioteca</button>
    </section>
    <section className="studio-catalog"><strong>Próximos cultos</strong>
      {content.services.length ? content.services.map((item) => <span key={item.id}>{item.title} · {new Date(item.date).toLocaleString("pt-BR")}</span>) :
        <span>Nenhum culto agendado.</span>}
      <button onClick={openServices}>Organizar cultos</button>
    </section>
  </div>;
}
