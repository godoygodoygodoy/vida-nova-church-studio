import { useConfirmation } from "../../components/Confirmation";
import { OptionPicker, StudioSelect } from "../../components/OptionPicker";
import { lazy, Suspense, useEffect, useState } from "react";
import { mediaUrl, type MediaAsset, type MediaKind } from "../../shared/ipc/media";

const labels: Record<MediaKind, string> = {
  images: "Imagens", videos: "Vídeos", backgrounds: "Fundos", models: "Modelos 3D", other: "Outros",
};
const kinds = Object.keys(labels) as MediaKind[];
const ModelPreview = lazy(() => import("./ModelPreview"));

export function MediaPage() {
  const confirm = useConfirmation();
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [selected, setSelected] = useState<MediaAsset>();
  const [kind, setKind] = useState<MediaKind>("images");
  const [category, setCategory] = useState("");
  const [query, setQuery] = useState("");
  const [unused, setUnused] = useState(false);
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState("");
  const [organize, setOrganize] = useState<{ name: string; kind: MediaKind }>();
  useEffect(() => {
    void window.studio?.media.list().then((result) => {
      if (result.ok) setAssets(result.value);
      else setStatus("Não foi possível abrir a biblioteca.");
    }).catch(() => setStatus("Não foi possível abrir a biblioteca."));
  }, []);

  async function add() {
    setPending(true);
    setStatus("");
    try {
      const result = await window.studio?.media.import(kind);
      if (!result?.ok) throw new Error();
      setAssets((list) => [...result.value, ...list]);
      if (result.value[0]) { setSelected(result.value[0]); setOrganize(undefined); }
    } catch {
      setStatus("Não foi possível importar o arquivo. Verifique o formato e o espaço disponível.");
    } finally {
      setPending(false);
    }
  }
  async function remove(asset: MediaAsset) {
    if (!await confirm(`Remover “${asset.original_name}” da biblioteca?`)) return;
    setPending(true);
    try {
      const result = await window.studio?.media.remove(asset.id);
      if (!result?.ok || !result.value) throw new Error();
      setAssets((list) => list.filter((item) => item.id !== asset.id));
      setSelected(undefined);
      setOrganize(undefined);
      setStatus("Arquivo removido da biblioteca.");
    } catch {
      setStatus("Não foi possível remover o arquivo. Verifique se está em uso.");
    } finally {
      setPending(false);
    }
  }

  async function organizeAsset(asset: MediaAsset) {
    if (!organize) return;
    setPending(true);
    try {
      const result = await window.studio?.media.organize(asset.id, organize.kind, organize.name);
      if (!result?.ok) throw new Error();
      setSelected(result.value);
      setAssets((list) => list.map((item) => item.id === asset.id ? result.value : item));
      setOrganize(undefined);
      setStatus("Organização atualizada.");
    } catch { setStatus("Não foi possível organizar este arquivo. Confira o nome e a categoria escolhida."); }
    finally { setPending(false); }
  }

  return <section className="studio-page">
    <header className="studio-heading"><h1>Biblioteca de mídia</h1>
      <div className="studio-actions"><OptionPicker label="Categoria da importação" value={kind}
        options={kinds.map((value) => ({ value, label: labels[value] }))} onChange={(value) => setKind(value as MediaKind)} />
        <button disabled={pending} onClick={() => void add()}>Importar arquivo</button></div>
    </header>
    <div className="studio-workspace">
      <aside className="studio-catalog">
        <label>Pesquisar <input value={query} onChange={(event) => setQuery(event.target.value)} /></label>
        <OptionPicker label="Categoria" value={category}
          options={[{ value: "", label: "Todas" }, ...kinds.map((value) => ({ value, label: labels[value] }))]} onChange={setCategory} />
        <label><input type="checkbox" checked={unused} onChange={(event) => setUnused(event.target.checked)} /> Apenas sem referência</label>
        {assets.filter((item) => (!category || item.kind === category) && (!unused || !item.used) &&
          item.original_name.toLocaleLowerCase().includes(query.toLocaleLowerCase())).map((item) =>
          <button key={item.id} aria-pressed={item.id === selected?.id} onClick={() => {
            setSelected(item); setOrganize(undefined); setStatus("");
          }}>{item.original_name}</button>)}
      </aside>
      {selected ? <article className="presentation-editor">
        <h2>{selected.original_name}</h2>
        <p>{labels[selected.kind]} · {new Intl.NumberFormat("pt-BR").format(selected.size)} B · {selected.used ? "Em uso" : "Sem referência"}</p>
        {selected.display === "image" && <img style={{ maxWidth: "100%" }} src={mediaUrl(selected.id)} alt={selected.original_name} onError={() => setStatus("Arquivo indisponível ou incompatível.")} />}
        {selected.display === "video" && <video style={{ maxWidth: "100%" }} src={mediaUrl(selected.id)} controls onError={() => setStatus("Vídeo indisponível ou incompatível.")} />}
        {selected.display === "model" && <Suspense fallback={<p role="status">Preparando prévia 3D…</p>}>
          <ModelPreview key={selected.id} asset={selected} />
        </Suspense>}
        {organize ? <div className="studio-fields">
          <label>Nome sem extensão <input maxLength={240} value={organize.name} onChange={(event) => setOrganize({ ...organize, name: event.target.value })} /></label>
          <StudioSelect label="Categoria" value={organize.kind} onChange={(value) => setOrganize({ ...organize, kind: value as MediaKind })}>
            {kinds.map((item) => <option key={item} value={item}>{labels[item]}</option>)}
          </StudioSelect>
          <button disabled={pending || !organize.name.trim()} onClick={() => void organizeAsset(selected)}>Salvar organização</button>
          <button onClick={() => setOrganize(undefined)}>Cancelar</button>
        </div> : <button onClick={() => setOrganize({ name: selected.original_name.replace(/(.+)\.[^.]+$/, "$1"), kind: selected.kind })}>
          Organizar arquivo
        </button>}
        <button disabled={selected.used || pending} onClick={() => void remove(selected)}>Remover da biblioteca</button>
      </article> : <p>Selecione um arquivo para consultar os detalhes.</p>}
    </div>
    <p role="status">{status}</p>
  </section>;
}
