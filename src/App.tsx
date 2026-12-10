
import { useLayoutEffect, useState, type CSSProperties } from "react";
import { House, PanelsTopLeft, CalendarDays, Music2, BookOpen, Images, Sparkles, Captions, Settings2 } from "lucide-react";
import { useAppearance } from "./modules/settings/useAppearance";
import { appearanceTokens } from "./modules/settings/appearance";
import { ConfirmationProvider } from "./components/Confirmation";
import brandLogo from "../assets/branding/vncs.png";
import { version } from "../package.json";
import { SettingsPage } from "./modules/settings/SettingsPage";
import { PresentationsPage } from "./modules/presentations/PresentationsPage";
import { MediaPage } from "./modules/media/MediaPage";
import { LiveControls } from "./modules/projection/LiveControls";
import { LiveOutput } from "./modules/projection/LiveOutput";
import { BiblePage } from "./modules/bible/BiblePage";
import { SongsPage } from "./modules/songs/SongsPage";
import { ServicesPage } from "./modules/services/ServicesPage";
import { RecentContent } from "./modules/dashboard/RecentContent";
import { useDashboardPreferences } from "./modules/settings/useDashboardPreferences";
import { LyricsStudioPage } from "./modules/lyrics/LyricsStudioPage";
import { EagleOrbit } from "./modules/media/EagleOrbit";

const navigation = [
  { id: "home", label: "Início", icon: House, section: "OPERAÇÃO" },
  { id: "presentations", label: "Apresentações", icon: PanelsTopLeft, section: "OPERAÇÃO" },
  { id: "services", label: "Cultos", icon: CalendarDays, section: "OPERAÇÃO" },
  { id: "songs", label: "Biblioteca de músicas", icon: Music2, section: "CONTEÚDO" },
  { id: "bible", label: "Bíblia", icon: BookOpen, section: "CONTEÚDO" },
  { id: "media", label: "Biblioteca de mídia", icon: Images, section: "CONTEÚDO" },
  { id: "motion", label: "Motion Studio", icon: Sparkles, section: "CRIAÇÃO" },
  { id: "lyrics", label: "Lyrics Studio", icon: Captions, section: "CRIAÇÃO" },
  { id: "settings", label: "Configurações", icon: Settings2, section: "SISTEMA" },
];

function OperatorApp() {
  const [activePage, setActivePage] = useState("home");
  const [presentationId, setPresentationId] = useState<string>();
  const preferences = useDashboardPreferences();
  const appearance = useAppearance();
  function openPresentation(id: string) { setPresentationId(id); setActivePage("presentations"); }
  const [originalMotion, setOriginalMotion] = useState(true);
  useLayoutEffect(() => { window.scrollTo(0, 0); }, [activePage]);

  const currentPage = navigation.find(
    (item) => item.id === activePage
  );

  return (
    <div className="app-shell operator-shell" data-theme={appearance.dark ? "dark" : "light"}
      style={appearanceTokens(appearance.value.palette, appearance.dark) as CSSProperties}>
      <ConfirmationProvider>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-symbol">
            <img src={brandLogo} alt="Vida Nova Church Studio" />
          </div>
          <div className="brand-text">
            <strong>VIDA NOVA</strong>
            <span>CHURCH STUDIO</span>
          </div>
        </div>

        <div className="workspace-label">ESPAÇO DE TRABALHO</div>

        <div className="nav-container">
          {["OPERAÇÃO", "CONTEÚDO", "CRIAÇÃO", "SISTEMA"].map(
            (section) => (
              <div className="nav-section" key={section}>
                <span className="nav-section-title">{section}</span>

                {navigation
                  .filter((item) => item.section === section)
                  .map((item) => (
                    <button
                      key={item.id}
                      className={`nav-item ${
                        activePage === item.id ? "active" : ""
                      }`}
                      onClick={() => setActivePage(item.id)}
                      aria-current={activePage === item.id ? "page" : undefined}
                    >
                      <span className="nav-icon"><item.icon size={17} aria-hidden="true" /></span>
                      <span>{item.label}</span>
                      {activePage === item.id && (
                        <span className="active-indicator" />
                      )}
                    </button>
                  ))}
              </div>
            )
          )}
        </div>

        <div className="sidebar-bottom">
          <div className="connection-status">
            <span className="status-dot" />
            <span>Sistema operacional</span>
          </div>
          <div className="version">VIDA NOVA STUDIO · v{version}</div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Vida Nova Studio</span>
            <span className="breadcrumb-separator">/</span>
            <strong>{currentPage?.label}</strong>
          </div>

          <div className="topbar-right">
            <span className="offline-label">
              <span className="status-dot" />
              Modo local
            </span>
            <div className="profile-avatar">VN</div>
          </div>
        </header>

        <div className="page-content" data-page={activePage}>
          <LiveControls />
          {activePage === "home" ? (
            <>
              <section className="welcome-section">
                <div>
                  <div className="eyebrow">
                    <span className="eyebrow-line" />
                    SEU ESPAÇO DE CRIAÇÃO
                  </div>
                  <h1>Prepare o culto.<br /><span>Entre em cena.</span></h1>
                  <p>A Paz do Senhor Jesus Cristo Irmão(ã)!! Seja bem-vindo(a) ao Vida Nova Church Studio!</p>
                </div>

                <EagleOrbit />
              </section>

              <section className="quick-section">
                <div className="section-heading">
                  <div>
                    <span className="section-overline">ACESSO RÁPIDO</span>
                    <h2>Comece por aqui</h2>
                  </div>
                </div>

                <div className="quick-grid">
                  <button
                    className="quick-card featured"
                    onClick={() => setActivePage("presentations")}
                  >
                    <div className="quick-icon purple">▤</div>
                    <div>
                      <h3>Apresentar ao vivo</h3>
                      <p>Abra uma apresentação e envie os slides ao telão.</p>
                    </div>
                    <span className="card-arrow">↗</span>
                  </button>

                  <button
                    className="quick-card"
                    onClick={() => setActivePage("songs")}
                  >
                    <div className="quick-icon pink">♫</div>
                    <div>
                      <h3>Adicionar música</h3>
                      <p>Organize letras na biblioteca.</p>
                    </div>
                    <span className="card-arrow">↗</span>
                  </button>

                  <button
                    className="quick-card"
                    onClick={() => setActivePage("motion")}
                  >
                    <div className="quick-icon blue">◈</div>
                    <div>
                      <h3>Motion Studio</h3>
                      <p>Explore o universo das animações.</p>
                    </div>
                    <span className="card-arrow">↗</span>
                  </button>
                </div>
              </section>

              <section className="recent-section" hidden={!preferences.showRecentActivity}>
                <div className="section-heading">
                  <div>
                    <span className="section-overline">SEU TRABALHO</span>
                    <h2>Atividade recente</h2>
                  </div>
                </div>

                {preferences.showRecentActivity && <RecentContent openPresentation={openPresentation}
                  openSongs={() => setActivePage("songs")} openServices={() => setActivePage("services")} />}
              </section>

              <footer className="dashboard-footer">
                <span>VIDA NOVA CHURCH STUDIO</span>
                <span>Feito para servir melhor.</span>
              </footer>
            </>
          ) : activePage === "motion" ? (
            <>
              <nav className="studio-actions motion-workspaces" aria-label="Área do Motion Studio">
                <button aria-pressed={originalMotion} onClick={() => setOriginalMotion(true)}>Renderizadores originais</button>
                <button aria-pressed={!originalMotion} onClick={() => setOriginalMotion(false)}>Animações de slides</button>
              </nav>
              {originalMotion ? <LyricsStudioPage motion /> : <PresentationsPage initialId={presentationId} initialMotion />}
            </>
          ) : activePage === "presentations" ? (
            <PresentationsPage initialId={presentationId} />
          ) : activePage === "bible" ? (
            <BiblePage openPresentation={openPresentation} />
          ) : activePage === "songs" ? (
            <SongsPage openPresentation={openPresentation} />
          ) : activePage === "services" ? (
            <ServicesPage openPresentation={openPresentation} />
          ) : activePage === "media" ? (
            <MediaPage />
           ) : activePage === "lyrics" ? (
            <LyricsStudioPage />
          ) : activePage === "settings" ? (
            <SettingsPage preferences={preferences} appearance={appearance} onBack={() => setActivePage("home")} />
          ) : (
            <section className="module-placeholder">
              <div className="placeholder-icon">
                {currentPage && <currentPage.icon size={30} aria-hidden="true" />}
              </div>
              <span className="section-overline">MÓDULO DO STUDIO</span>
              <h1>{currentPage?.label}</h1>
              <p>
                Este espaço está preparado para receber suas
                ferramentas. Estamos construindo o módulo.
              </p>
              <button
                className="back-button"
                onClick={() => setActivePage("home")}
              >
                ← Voltar ao início
              </button>
            </section>
          )}
        </div>
      </main>
      </ConfirmationProvider>
    </div>
  );
}

function App() {
  const hash = window.location.hash;
  if (hash === "#output-screen" || hash === "#output-stage") {
    return <LiveOutput role={hash === "#output-screen" ? "screen" : "stage"} />;
  }
  if (/^#identify-\d+$/.test(hash)) return <main className="monitor-identity">{hash.slice(10)}</main>;
  return <OperatorApp />;
}

export default App;
