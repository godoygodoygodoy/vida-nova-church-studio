import { useEffect, useState } from "react";
import type { Monitor, OutputProfile, OutputRole, ShortcutAction } from "../../shared/ipc/projection";

const keyboardLabels: Record<ShortcutAction, string> = {
  next: "Avançar", previous: "Voltar", togglePause: "Pausar ou retomar", black: "Tela preta",
  stop: "Encerrar", start: "Iniciar apresentação", selectContent: "Selecionar conteúdo",
};
const keyboardOptions = ["PageDown", "PageUp", "ArrowLeft", "ArrowRight", "Escape", " ", "F6", "F7", "F8", "F9", "F10",
  ..."abcdefghijklmnopqrstuvwxyz0123456789"];

export function MonitorSettings() {
  const api = window.studio?.projection;
  const [monitors, setMonitors] = useState<Monitor[]>([]);
  const [profile, setProfile] = useState<OutputProfile>();
  const [status, setStatus] = useState("");

  async function refresh() {
    try {
      const result = await api?.monitors();
      if (!result?.ok) throw new Error();
      setMonitors(result.value.monitors);
      setProfile(result.value.profile);
    } catch { setStatus("Não foi possível detectar os monitores."); }
  }
  useEffect(() => { void refresh(); }, []);

  async function act(operation?: Promise<{ ok: boolean }>, message = "") {
    try {
      if (!(await operation)?.ok) throw new Error();
      setStatus(message);
    } catch { setStatus("Falha na configuração. Confira se as telas selecionadas estão disponíveis e são diferentes."); }
  }

  return <section className="studio-page presentation-editor">
    <h2>Monitores</h2>
    <div className="studio-actions">
      <button onClick={() => void refresh()}>Detectar novamente</button>
      <button onClick={() => void act(api?.identify())}>Identificar telas</button>
    </div>
    {profile && <>
      <div className="studio-fields">
        {(["operator", "screen", "stage"] as const).map((role) => <label key={role}>
          {{ operator: "Operador", screen: "Telão", stage: "Retorno" }[role]}
          <select value={profile[role] ?? ""} onChange={(event) =>
            setProfile({ ...profile, [role]: event.target.value ? Number(event.target.value) : null })}>
            <option value="">Sem atribuição</option>
            {profile[role] !== null && !monitors.some((item) => item.id === profile[role]) &&
              <option value={profile[role] ?? ""}>Monitor desconectado</option>}
            {monitors.map((monitor, index) => <option key={monitor.id} value={monitor.id}>
              {index + 1} · {monitor.label || "Monitor"} · {monitor.width}×{monitor.height} · {Math.round(monitor.scale * 100)}%
            </option>)}
          </select>
        </label>)}
        <label>Fundo do retorno <input type="color" value={profile.stageBackground}
          onChange={(event) => setProfile({ ...profile, stageBackground: event.target.value })} /></label>
      </div>
      <label><input type="checkbox" checked={profile.stageNext} onChange={(event) =>
        setProfile({ ...profile, stageNext: event.target.checked })} /> Mostrar a próxima parte no retorno</label>
      <label>Mensagem do retorno fora de operação <input value={profile.stageIdleText} maxLength={140}
        onChange={(event) => setProfile({ ...profile, stageIdleText: event.target.value })} /></label>
      <h3>Atalhos</h3>
      <div className="studio-fields">
        {(Object.keys(keyboardLabels) as ShortcutAction[]).map((action) => <label key={action}>{keyboardLabels[action]}
          <select value={profile.shortcuts[action]} onChange={(event) => setProfile({
            ...profile, shortcuts: { ...profile.shortcuts, [action]: event.target.value },
          })}>
            {keyboardOptions.map((key) => <option key={key} value={key}>{key === " " ? "Espaço" : key}</option>)}
          </select>
        </label>)}
      </div>
      <div className="studio-actions">
        <button onClick={() => void act(api?.configure(profile), "Configuração salva.")}>Salvar atribuições</button>
        {(["screen", "stage"] as OutputRole[]).map((role) => <button key={role} onClick={() => void act(api?.show(role))}>
          {role === "screen" ? "Abrir telão" : "Abrir retorno"}
        </button>)}
      </div>
    </>}
    <p role="status">{status}</p>
  </section>;
}
