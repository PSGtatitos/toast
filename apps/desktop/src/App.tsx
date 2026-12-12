import { useCallback, useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";

type Installation = {
  id: string;
  distribution: "steam" | "epic" | "manual";
  launcher: "steam" | "epic_games_launcher" | "heroic" | "legendary" | "manual";
  root: string;
  runtime: "native" | "proton_or_wine" | "unknown";
  buildFingerprint: string | null;
  confidence: "high" | "medium" | "user_selected";
};

function ToastMark({ small = false }: { small?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className={small ? "toast-mark toast-mark-small" : "toast-mark"}
      viewBox="0 0 64 64"
      fill="none"
    >
      <path
        d="M15 29a17 17 0 0 1 34 0c0 3-1.6 5.3-4.1 6.7V52H19.1V35.7C16.6 34.3 15 32 15 29Z"
        fill="#FFF2D8"
        stroke="#D97735"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path d="m49 13 4-5M55 20l5-2M47 6l1-5" stroke="#4FB6A8" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

function launcherName(installation: Installation) {
  if (installation.launcher === "epic_games_launcher") return "Epic Games Launcher";
  if (installation.launcher === "steam") return "Steam";
  if (installation.launcher === "heroic") return "Heroic";
  if (installation.launcher === "legendary") return "Legendary";
  return "Selected folder";
}

function distributionName(distribution: Installation["distribution"]) {
  if (distribution === "epic") return "Epic Games";
  if (distribution === "steam") return "Steam";
  return "Unknown store";
}

function runtimeName(runtime: Installation["runtime"]) {
  if (runtime === "proton_or_wine") return "Proton / Wine";
  if (runtime === "native") return "Native Linux";
  return "Not identified";
}

function App() {
  const [installations, setInstallations] = useState<Installation[]>([]);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanned, setScanned] = useState(false);

  const scan = useCallback(async () => {
    setScanning(true);
    setScanError(null);
    try {
      const found = await invoke<Installation[]>("scan_installations");
      setInstallations(found);
      setScanned(true);
    } catch {
      setScanError("Install scanning is available in the Toast desktop app.");
    } finally {
      setScanning(false);
    }
  }, []);

  useEffect(() => {
    void scan();
  }, [scan]);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-lockup">
          <div className="brand-icon"><ToastMark small /></div>
          <div className="brand-name">Toast<span>Launcher</span></div>
        </div>

        <div className="sidebar-label">YOUR LIBRARY</div>
        <nav className="side-nav" aria-label="Main navigation">
          <button className="nav-item active" type="button"><span className="nav-symbol">⌂</span>Overview</button>
          <button className="nav-item" type="button" disabled><span className="nav-symbol">▦</span>Workshop maps<span className="soon-dot" /></button>
          <button className="nav-item" type="button" disabled><span className="nav-symbol">✳</span>Presets<span className="soon-dot" /></button>
        </nav>

        <div className="sidebar-bottom">
          <div className="read-only-icon">✓</div>
          <div><strong>Read-only for now</strong><span>Your game files stay untouched.</span></div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">Library <span>/</span> Overview</div>
          <div className="platform-chip"><span className="platform-dot" /> Linux prototype</div>
        </header>

        <div className="content-wrap">
          <section className="welcome-row">
            <div>
              <p className="eyebrow">A LITTLE MORE PERSONAL</p>
              <h1>Your Rocket League,<br /><em>your setup.</em></h1>
              <p className="welcome-copy">Find your game install and get your local library ready.</p>
            </div>
            <div className="hero-toast" aria-hidden="true"><ToastMark /></div>
          </section>

          <section className="install-section" aria-labelledby="install-heading">
            <div className="section-heading">
              <div>
                <p className="eyebrow">FIRST THINGS FIRST</p>
                <h2 id="install-heading">Game installations</h2>
              </div>
              <button className="scan-button" onClick={() => void scan()} disabled={scanning}>
                <span className={scanning ? "scan-icon spinning" : "scan-icon"}>↻</span>
                {scanning ? "Scanning…" : "Scan again"}
              </button>
            </div>

            {scanError ? (
              <div className="empty-card error-card">
                <div className="empty-icon">!</div>
                <div><h3>Open Toast on your desktop</h3><p>{scanError}</p></div>
              </div>
            ) : installations.length > 0 ? (
              <div className="install-grid">
                {installations.map((installation) => (
                  <article className="install-card" key={installation.id}>
                    <div className="card-topline">
                      <div className="game-badge"><span>RL</span></div>
                      <span className="status-pill"><span />Found</span>
                    </div>
                    <h3>Rocket League</h3>
                    <p className="install-source">{distributionName(installation.distribution)} <span>·</span> {launcherName(installation)}</p>
                    <div className="detail-list">
                      <div><span>Install folder</span><strong title={installation.root}>{installation.root}</strong></div>
                      <div><span>Runtime</span><strong>{runtimeName(installation.runtime)}</strong></div>
                    </div>
                    <div className="card-footer"><span className="check-mark">✓</span>Install found on this device</div>
                  </article>
                ))}
                <div className="add-install-card">
                  <div className="plus-mark">＋</div>
                  <strong>Have another install?</strong>
                  <span>Steam and Epic copies are both supported.</span>
                  <button type="button" onClick={() => void scan()} disabled={scanning}>Look again</button>
                </div>
              </div>
            ) : (
              <div className="empty-card">
                <div className="empty-icon"><ToastMark small /></div>
                <div>
                  <h3>{scanned ? "No installs found yet" : "Looking for Rocket League…"}</h3>
                  <p>{scanned ? "Check that Steam or Epic Games Launcher is installed, or try scanning again." : "Toast checks your Steam libraries and Epic Games Launcher install list."}</p>
                  {scanned && <button className="text-button" onClick={() => void scan()}>Scan again <span>→</span></button>}
                </div>
              </div>
            )}
          </section>

          <section className="next-section">
            <div className="section-heading compact-heading">
              <div><p className="eyebrow">COMING TO YOUR LIBRARY</p><h2>Make it yours</h2></div>
            </div>
            <div className="feature-grid">
              <article className="feature-card maps-card">
                <div className="feature-icon">▦</div>
                <div><h3>Workshop maps</h3><p>Browse, sort, and keep your favorite maps close.</p></div>
                <span className="coming-pill">Coming soon</span>
              </article>
              <article className="feature-card presets-card">
                <div className="feature-icon">✳</div>
                <div><h3>Cosmetic presets</h3><p>Plan and organize the looks you want to play.</p></div>
                <span className="coming-pill">Coming soon</span>
              </article>
            </div>
          </section>

          <footer className="page-footer"><span>Made for your local setup.</span><span>Toast Launcher <b>·</b> Early prototype</span></footer>
        </div>
      </main>
    </div>
  );
}

export default App;
