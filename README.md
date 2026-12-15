<div align="center">

  <img src="assets/forgeui-banner.svg" alt="ForgeUi" width="100%" />

  <br />

  <h1>FORGEUI</h1>
  <h3>THE BEDROCK UI WORKSHOP</h3>
  <p><strong>Design interfaces. Shape the code. Ship resource packs.</strong></p>
  <p>A visual + code-first workspace for building custom Minecraft Bedrock UI.</p>

  <p>
    <a href="#-the-workshop">Explore the workshop</a> ·
    <a href="#-feature-set">Feature set</a> ·
    <a href="#-development-roadmap">Roadmap</a> ·
    <a href="https://github.com/onlyvel/ForgeUi/issues">Suggest an idea</a>
  </p>

  <br />

  <img src="https://img.shields.io/badge/PROJECT-EARLY%20DEVELOPMENT-C47A45?style=flat-square" alt="Early development" />
  <img src="https://img.shields.io/badge/PLATFORM-WEB%20FIRST%20%7C%20DESKTOP%20LATER-405A73?style=flat-square" alt="Web first, desktop later" />
  <img src="https://img.shields.io/badge/BUILT%20FOR-MINECRAFT%20BEDROCK-527A62?style=flat-square" alt="Minecraft Bedrock" />
  <img src="https://img.shields.io/badge/LICENSE-NOT%20SELECTED-777777?style=flat-square" alt="License not selected" />

</div>

---

## 🔨 What is ForgeUi?

ForgeUi is a web-first development workspace for **Minecraft Bedrock UI creation**. It is currently an early prototype with a working editor shell, live JSON source editing, a visual layout canvas, basic diagnostics, and project exports.

It brings the visual workflow and the code workflow into one place. Start with a template, build on a visual canvas, edit the underlying files directly, reuse components, and prepare the result for a resource pack.

The goal is simple: **make UI creation easier to approach without putting a ceiling on what creators can build.**

> [!NOTE]
> ForgeUi is under active development. Some workspace features are implemented in the current prototype; templates, full Bedrock schema validation, AI integrations, and advanced project management remain planned.

## 🧭 The Workshop

ForgeUi is designed around one connected workspace. Each tool works with the same project rather than creating disconnected copies.

<div align="center">
  <img src="assets/forgeui-workspace.svg" alt="ForgeUi workspace concept showing the project explorer, visual editor, properties inspector, and validation panel" width="100%" />
  <sub><strong>Workspace concept:</strong> an illustrative placeholder, not a screenshot of a working application.</sub>
</div>

```mermaid
flowchart LR
    A["📁 Project"] --> B["🎨 Visual Editor"]
    A --> C["⌨️ Code Editor"]
    B <--> D["⚙️ Shared Project Core"]
    C <--> D
    D --> E["👁️ Preview"]
    D --> F["✓ Validation"]
    D --> G["✦ AI Assistant"]
    E --> H["📦 Export"]
    F --> H
    G <--> D
    H --> I[".mcpack / Raw Files"]
```

### Workspace shortcuts

| Shortcut | Action |
|---|---|
| Ctrl/⌘ + S | Save workspace locally |
| Ctrl/⌘ + Shift + F | Format JSON |
| Ctrl/⌘ + Z | Undo editor change |
| Ctrl/⌘ + Shift + Z or Ctrl/⌘ + Y | Redo editor change |
| Ctrl/⌘ + D | Duplicate selected element |
| Delete / Backspace | Delete selected element |
| Escape | Select the root panel |

### A workspace built for making things

| Workspace area | What it does |
|---|---|
| **Project Explorer** | Organize screens, UI files, assets, and reusable parts. |
| **Design Canvas** | Arrange interface elements visually. |
| **Properties Inspector** | Adjust layout, appearance, and behavior. |
| **Code Editor** | Edit source files with syntax-aware tooling. |
| **Preview Panel** | Inspect the current interface in a browser simulation. |
| **Diagnostics** | Review validation results and compatibility warnings. |
| **AI Assistant** | Ask for project-aware help and controlled edits. |


## ✦ Feature Set

<table>
  <tr>
    <td width="50%" valign="top">

### 🎨 Hybrid Editor
- Live JSON source editor
- UI hierarchy with element selection
- Canvas element movement and numeric resizing
- Touch-friendly multi-selection
- Basic X/Y alignment and optional 8px snapping
- Properties inspector and local workspace recovery
- Undo/redo history for editor changes
- Advanced layout tools planned

    </td>
    <td width="50%" valign="top">

### 👁️ Preview & Validation
- Live browser-based layout simulation
- Nested panel and control preview
- JSON syntax validation
- Basic UI structure and anchor hints
- Full Bedrock schema and reference validation planned
- In-game verification remains necessary

    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">

### 🧩 Creative Library
- Ready-to-use templates
- Reusable UI components
- Function and preset library
- Custom component creation
- Project asset management

    </td>
    <td width="50%" valign="top">

### ✦ AI Development Assistant
- Multiple AI providers
- Custom API key, Base URL, and model
- Provider profiles and connection tests
- Project-aware generation and editing
- MCP tool integration with permissions

    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">

### 📦 Import & Export
- Import text-based source ZIP archives (JSON, JS, TS, CSS, LANG, and Markdown)
- Export source files as a folder-preserving ZIP
- Basic resource-pack structure
- `.mcpack` packaging with manifest UUID placeholder replacement
- File-path and manifest checks before export
- UI structure hints during export
- Binary asset import, .mcpack import, and full format validation planned

    </td>
    <td width="50%" valign="top">

### 🖥️ Web & Desktop
- Web-first development
- Desktop application planned
- Shared core engine
- Consistent project format
- Future extension ecosystem

    </td>
  </tr>
</table>

## ✧ AI Without Provider Lock-in

ForgeUi is planned with a provider-adapter approach. Users can bring compatible AI services and configure them inside the application.

| Provider type | Planned configuration |
|---|---|
| OpenAI | Provider connection |
| Anthropic | Provider connection |
| Google Gemini | Provider connection |
| OpenAI-compatible APIs | Custom Base URL and model |
| Other compatible endpoints | Depends on API compatibility |

**MCP integration** is intended to let AI assistants interact with project files and ForgeUi tools through controlled operations.

> **Security rule:** API credentials must not be included in exported resource packs, committed to the repository, or exposed in client logs.

## 🧪 Preview Is Not the Game Engine

A browser preview can help creators work faster, but it cannot automatically reproduce every behavior of Minecraft Bedrock.

ForgeUi will keep three things distinct:

| Layer | Purpose |
|---|---|
| **Simulation** | Visualize layouts and supported interactions in the browser. |
| **Validation** | Check schemas, references, and known format constraints. |
| **In-game testing** | Verify the resource pack in Minecraft Bedrock itself. |

Compatibility claims should come from testing, not guesswork.

## 🧱 Design Principles

- **Bedrock-aware** · Respect real UI formats and engine constraints.
- **One source of truth** · Editor, preview, AI, and export share one project model.
- **Creator freedom** · Guided workflows for beginners, direct control for advanced users.
- **Honest diagnostics** · Clearly report errors, warnings, and unverified behavior.
- **Safe automation** · AI changes are permission-aware and reviewable.
- **Maintainable core** · Modular architecture, documented interfaces, and automated tests.

## 🗺️ Development Roadmap

The roadmap is a direction, not a promise of release dates. Milestones will move to complete only when their work is implemented and verified.

| Milestone | Focus | Status |
|:--|:--|:--:|
| **M1** | Core foundation and project architecture | 🟡 Prototype |
| **M2** | Hybrid visual and code editor | 🟡 In progress |
| **M3** | Preview and basic validation | 🟡 Prototype |
| **M4** | Templates, components, functions, and assets | ◻ Planned |
| **M5** | AI providers, assistant, and MCP | ◻ Planned |
| **M6** | Import, build pipeline, and export hardening | 🟡 Partial |
| **M7** | Desktop app and extension ecosystem | ◻ Planned |
| **M8** | Automated tests, security, documentation, and release | ◻ Planned |

## 🧰 Proposed Technology

These are candidate technologies and may change after implementation research.

| Area | Candidate |
|---|---|
| Frontend | React + TypeScript |
| Build tooling | Vite |
| Styling | Tailwind CSS |
| UI primitives | shadcn/ui |
| Code editor | Monaco Editor |
| Drag and drop | dnd-kit |
| State management | Zustand |
| Backend | Node.js + Fastify |
| Database | PostgreSQL / Supabase |
| Validation | Zod |
| AI integration | Provider adapter architecture |
| Tool integration | Model Context Protocol |
| Testing | Vitest + Playwright |
| Desktop | Tauri |
| Hosting direction | Cloudflare |

## 🚧 Current Project Status

<div align="center">

| Area | Status |
|:--|:--:|
| Repository & branding | 🟢 Implemented |
| Responsive application shell | 🟢 Implemented |
| JSON source editor and hierarchy | 🟢 Prototype |
| Visual canvas and inspector | 🟡 In progress |
| Basic validation and preview | 🟡 Prototype |
| Source ZIP and .mcpack export | 🟡 Basic implementation |
| Templates, AI & MCP | ⚪ Planned |
| Desktop application | ⚪ Planned |

</div>

**Current stage:** functional web prototype. The current build supports a responsive workspace, JSON editing, element hierarchy, canvas selection and positioning, multi-selection, alignment, optional grid snapping, basic structural hints, text-based ZIP import, and source/resource-pack export. It is not yet a complete Minecraft Bedrock UI authoring environment. Full schema validation, importing, templates, reusable components, undo/redo, AI integrations, and automated compatibility testing are still outstanding. There is no public release date.

## 🤝 Contributing

The development setup and contribution guide will be published when the application scaffold is ready.

Until then, useful contributions include:
- Focused feature requests and design feedback.
- Minecraft Bedrock UI format references.
- Reproducible compatibility findings.
- Documentation corrections and architecture discussion.

Please never submit API keys, passwords, or private project data.

## 🐛 Issues & Feedback

Found a problem or have an idea?

- [Open an issue](https://github.com/onlyvel/ForgeUi/issues/new)
- [Browse existing issues](https://github.com/onlyvel/ForgeUi/issues)

When reporting a bug, include the expected behavior, actual behavior, and reproduction steps.

## 📄 License

**No license has been selected yet.** Until a license file is added, the repository remains under default copyright terms. Do not assume that it is available for unrestricted reuse.

## ⚖️ Disclaimer

ForgeUi is an independent project and is not affiliated with, endorsed by, or sponsored by Mojang Studios or Microsoft. Minecraft is a trademark of Microsoft.

---

<div align="center">

  <img src="assets/forgeui-banner.svg" alt="ForgeUi anvil mark" width="190" />

  <h2>FORGEUI</h2>
  <p><strong>DESIGN · BUILD · PREVIEW · EXPORT</strong></p>
  <p>Forging better UI workflows for Minecraft Bedrock.</p>

  <a href="https://github.com/onlyvel/ForgeUi">REPOSITORY</a> ·
  <a href="https://github.com/onlyvel/ForgeUi/issues">ISSUES</a>

  <sub>Made for creators who want more control over Bedrock UI.</sub>

</div>
