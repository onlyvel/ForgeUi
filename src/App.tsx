const navigation = [
  { label: "Overview", icon: "◫", active: true },
  { label: "Projects", icon: "▧", active: false },
  { label: "Templates", icon: "▦", active: false },
  { label: "Components", icon: "◇", active: false },
];

const setupItems = [
  { title: "Project engine", detail: "Shared project model", status: "Planned" },
  { title: "Visual workspace", detail: "Canvas and inspector", status: "Planned" },
  { title: "Bedrock preview", detail: "Browser-based simulation", status: "Planned" },
];

function AnvilMark() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d="M7 10h34l-4 9H12L7 10Z" />
      <path d="M13 22h22l-4 8H17l-4-8Z" />
      <path d="M19 33h10l-2 6h-6l-2-6Z" />
    </svg>
  );
}

function App() {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="/" aria-label="ForgeUi home">
          <span className="brand-mark"><AnvilMark /></span>
          <span className="brand-copy">
            <strong>ForgeUi</strong>
            <small>BEDROCK UI WORKSHOP</small>
          </span>
        </a>

        <div className="sidebar-label">WORKSPACE</div>
        <nav className="main-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <div className={item.active ? "nav-item active" : "nav-item"} key={item.label}>
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
              {item.active && <span className="active-dot" />}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-label">PROJECT STATUS</div>
          <div className="status-card">
            <span className="status-indicator" />
            <div>
              <strong>Foundation stage</strong>
              <small>Application scaffold</small>
            </div>
          </div>
          <div className="profile-row">
            <div className="profile-avatar">F</div>
            <div><strong>ForgeUi</strong><small>Local workspace</small></div>
            <span className="profile-menu">···</span>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><b>/</b><strong>Overview</strong></div>
          <div className="topbar-right">
            <span className="version-tag">EARLY DEVELOPMENT</span>
            <div className="topbar-avatar">F</div>
          </div>
        </header>

        <div className="page-content">
          <section className="welcome-row">
            <div>
              <div className="eyebrow"><span /> THE WORKSHOP IS TAKING SHAPE</div>
              <h1>Build something<br /><em>worth forging.</em></h1>
              <p className="welcome-description">
                A focused workspace for designing, editing, and preparing Minecraft Bedrock interfaces.
              </p>
            </div>
            <div className="welcome-art" aria-hidden="true">
              <div className="art-grid" />
              <div className="art-anvil"><AnvilMark /></div>
              <span className="art-caption">DESIGN · BUILD · SHIP</span>
            </div>
          </section>

          <section className="section-block">
            <div className="section-heading">
              <div><span className="section-kicker">GETTING STARTED</span><h2>Your workshop</h2></div>
              <span className="muted-label">01 / FOUNDATION</span>
            </div>
            <div className="project-card">
              <div className="project-icon">▧</div>
              <div className="project-info">
                <strong>Your first Bedrock UI project</strong>
                <p>Project creation will be available when the core engine is ready.</p>
              </div>
              <span className="coming-soon">COMING LATER</span>
            </div>
          </section>

          <section className="section-block setup-section">
            <div className="section-heading">
              <div><span className="section-kicker">BUILD PROGRESS</span><h2>Core foundations</h2></div>
              <span className="muted-label">0 OF 3 COMPLETE</span>
            </div>
            <div className="setup-grid">
              {setupItems.map((item, index) => (
                <article className="setup-card" key={item.title}>
                  <div className="setup-card-top">
                    <span className="step-number">0{index + 1}</span>
                    <span className="planned-dot" />
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.detail}</p>
                  <span className="planned-label">{item.status}</span>
                </article>
              ))}
            </div>
          </section>

          <footer className="page-footer">
            <span>FORGEUI <b>·</b> THE BEDROCK UI WORKSHOP</span>
            <span>Built for creators who want more control.</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default App;
