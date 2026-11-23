import { useEffect, useState } from "react";

export function StorageSettings() {
  const api = window.studio?.storage;
  const [details, setDetails] = useState<{ version: string; schema: number; media: number }>();
  const [status, setStatus] = useState("");
  const [working, setWorking] = useState(false);
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    void api?.info().then((result) => {
      if (result.ok) setDetails(result.value);
      else setStatus("Não foi possível carregar o diagnóstico local.");
    }).catch(() => setStatus("Não foi possível carregar o diagnóstico local."));
  }, [api]);

  async function operation(kind: "backup" | "restore") {
    if (!api) return;
    setWorking(true);
    setStatus("");
    try {
      if (kind === "backup") {
        const result = await api.backup();
        if (!result.ok) throw new Error();
        if (result.value) setStatus(`Backup salvo em ${result.value.path}`);
      } else {
        const result = await api.restore();
        if (!result.ok) throw new Error();
        if (result.value) {
          setRestored(true);
          setStatus(result.value.recovery ?
            `Dados restaurados. Perfil anterior preservado em ${result.value.recovery}` : "Dados restaurados.");
        }
      }
    } catch {
      setStatus("Operação indisponível. Verifique o backup, o espaço livre, o destino e se a sessão ao vivo foi encerrada.");
    } finally { setWorking(false); }
  }
  return <section className="studio-page presentation-editor">
    <h2>Armazenamento e diagnóstico</h2>
    {details && <p>VNCS {details.version} · esquema {details.schema} · {details.media} arquivos cadastrados</p>}
    <div className="studio-actions">
      <button disabled={working || restored} onClick={() => void operation("backup")}>Criar backup</button>
      <button disabled={working || restored} onClick={() => void operation("restore")}>Restaurar backup</button>
      {restored && <button onClick={() => window.location.reload()}>Recarregar dados</button>}
    </div>
    <p role="status">{status}</p>
  </section>;
}
