import type { useDashboardPreferences } from "./useDashboardPreferences";
import { MonitorSettings } from "../projection/MonitorSettings";
import { StorageSettings } from "./StorageSettings";
import "./settings.css";
import { AppearanceSettings } from "./AppearanceSettings";
import type { useAppearance } from "./useAppearance";

type SettingsPageProps = {
  preferences: ReturnType<typeof useDashboardPreferences>;
  appearance: ReturnType<typeof useAppearance>;
  onBack: () => void;
};

export function SettingsPage({ preferences, appearance, onBack }: SettingsPageProps) {
  return (
    <section className="module-placeholder settings-page">
      <div className="placeholder-icon" aria-hidden="true">⚙</div>
      <span className="section-overline">MÓDULO DO STUDIO</span>
      <h1>Configurações</h1>
      <AppearanceSettings appearance={appearance} />
      <div className="settings-card">
        <h2>Início</h2>
        <label>
          <input
            type="checkbox"
            checked={preferences.showRecentActivity}
            disabled={!preferences.ready || preferences.pending}
            onChange={(event) => void preferences.save(event.currentTarget.checked)}
          />
          Mostrar atividade recente
        </label>
        {preferences.pending && (
          <p role="status">{preferences.ready ? "Salvando preferência…" : "Carregando preferência…"}</p>
        )}
        {preferences.message && (
          <p role={preferences.message.error ? "alert" : "status"}>{preferences.message.text}</p>
        )}
        {!preferences.ready && !preferences.pending && (
          <button className="text-button" onClick={preferences.retry}>Tentar novamente</button>
        )}
      </div>
      <MonitorSettings />
      <StorageSettings />
      <button className="back-button" onClick={onBack}>← Voltar ao início</button>
    </section>
  );
}
