<!--
  ForgeUi README
  Replace the placeholders marked [TODO] as the project becomes available.
-->

<p align="center">
  <img src="assets/forgeui-banner.svg" alt="ForgeUi - Minecraft Bedrock UI Development Platform" width="100%" />
</p>

<h1 align="center">ForgeUi</h1>

<p align="center">
  <strong>A professional, AI-powered development environment for Minecraft Bedrock UI.</strong>
  <br />
  Design, build, preview, validate, and export custom interfaces for Minecraft Bedrock.
</p>

<p align="center">
  <a href="#-overview">Overview</a> ·
  <a href="#-planned-capabilities">Capabilities</a> ·
  <a href="#️-technology-direction">Technology</a> ·
  <a href="#️-project-status">Status</a> ·
  <a href="#-roadmap">Roadmap</a>
</p>

<p align="center">
  <img alt="Status" src="https://img.shields.io/badge/status-early%20planning-CA8A4B?style=flat-square" />
  <img alt="Platform" src="https://img.shields.io/badge/platform-web%20%7C%20desktop-526777?style=flat-square" />
  <img alt="Target" src="https://img.shields.io/badge/target-Minecraft%20Bedrock-3B826B?style=flat-square" />
  <img alt="License" src="https://img.shields.io/badge/license-TBD-lightgrey?style=flat-square" />
</p>

---

## 📌 Overview

**ForgeUi** is a planned UI development platform dedicated to **Minecraft Bedrock Edition**. It aims to bring visual design tools, direct code editing, live preview, reusable resources, and AI-assisted workflows into one unified workspace.

ForgeUi is intended for both beginners and experienced creators. Users should be able to start from a ready-made template, build interfaces visually, edit the underlying code, or combine both workflows.

> **Project direction:** one workspace for creating, understanding, testing, and packaging Minecraft Bedrock UI projects.

## ✨ Planned Capabilities

The capabilities below describe the product direction. They are not claims that these features are already implemented.

### 🧩 Hybrid UI Editor
- Visual editor with drag-and-drop interactions.
- Direct source-code editing.
- Synchronized visual and code workflows.
- Layers, properties, reusable components, and custom components.
- Undo, redo, and project recovery.

### 👁️ Preview & Diagnostics
- Live preview while editing.
- Resolution and layout simulation.
- Interactive control simulation where supported.
- Validation, compatibility checks, and actionable diagnostics.
- A clear distinction between browser simulation and verification inside Minecraft Bedrock.

### 🧰 Templates & Libraries
- Ready-to-use UI templates.
- Reusable component and function libraries.
- Asset management and project presets.
- Custom components that can be reused across projects.

### 🤖 AI Assistant & MCP
- AI-assisted UI generation and editing.
- Support for multiple AI providers, subject to provider API compatibility.
- Custom API key, base URL, and model configuration.
- Provider connection testing and model selection where supported.
- MCP tools for controlled project access, file operations, validation, and documentation lookup.
- Reviewable changes, permission controls, and project-aware context.

### 📦 Import & Export
- Export source files and project assets.
- Generate Minecraft Bedrock resource-pack structure.
- Package projects as `.mcpack`.
- Import existing projects for inspection and editing.
- Validate project structure before packaging.

### 🖥️ Web & Desktop
- Web application as the first development target.
- Desktop application planned to share the same core engine.
- A consistent project format and workflow across supported platforms.

## 🖼️ Preview

> [TODO: Add real ForgeUi application screenshots or a short demo once the interface exists.]

| Dashboard | Visual Editor |
|:---:|:---:|
| ![Dashboard placeholder](https://placehold.co/720x420/17212b/e8edf2?text=ForgeUi+Dashboard+Preview) | ![Visual editor placeholder](https://placehold.co/720x420/17212b/e8edf2?text=Visual+Editor+Preview) |
| **Live Preview** | **AI Assistant** |
| ![Live preview placeholder](https://placehold.co/720x420/17212b/e8edf2?text=Live+Preview) | ![AI assistant placeholder](https://placehold.co/720x420/17212b/e8edf2?text=AI+Assistant) |

*These are temporary placeholders, not screenshots of implemented features.*

## 🧭 Product Principles

ForgeUi is being planned around the following principles:

1. **Bedrock-aware:** understand the target UI formats and their actual engine constraints.
2. **One project model:** visual editing, code editing, preview, AI tools, and export work from a shared project representation.
3. **Honest preview:** clearly communicate what is simulated, validated, or tested in the game.
4. **Reliable output:** generated files should be structured, validated, and suitable for the declared target.
5. **Safe AI operations:** protect credentials and require appropriate permissions for project-changing tools.
6. **Maintainable architecture:** prefer modular systems, documented interfaces, and automated tests over shortcuts.

## 🏗️ Technology Direction

The following is the current proposed stack. Final choices may change after technical validation.

| Area | Proposed technology |
|---|---|
| Frontend | React + TypeScript |
| Build tooling | Vite |
| Styling | Tailwind CSS |
| UI components | shadcn/ui |
| Code editor | Monaco Editor |
| Drag and drop | dnd-kit |
| State management | Zustand |
| Backend | Node.js + Fastify |
| Database & services | Supabase / PostgreSQL |
| Validation | Zod |
| AI integration | Provider adapter architecture |
| Tool integration | Model Context Protocol (MCP) |
| Testing | Vitest + Playwright |
| Desktop | Tauri |
| Hosting direction | Cloudflare |

## 🗺️ Roadmap

Development is planned in milestones. Items may be reprioritized as technical research and implementation progress.

- [ ] **M1 — Core Foundation:** repository structure, shared core, project model, application shell, and design system.
- [ ] **M2 — Editor Experience:** visual editor, code editor, inspector, layers, and synchronized editing.
- [ ] **M3 — Preview & Compatibility:** preview engine, diagnostics, validation, and Bedrock compatibility research.
- [ ] **M4 — Creative Ecosystem:** templates, components, functions, presets, and asset management.
- [ ] **M5 — AI Development Environment:** provider configuration, AI editing, MCP integration, and permissions.
- [ ] **M6 — Import, Build & Export:** project import, validation, raw source export, and `.mcpack` packaging.
- [ ] **M7 — Platform Expansion:** desktop application, extensions, sharing, and optional cloud sync.
- [ ] **M8 — Production Readiness:** automated testing, security review, performance, documentation, and release.

## 🚧 Project Status

**ForgeUi is in its initial planning and foundation stage.** The repository currently contains project documentation and branding assets. The application, editor, preview engine, AI integrations, and export pipeline are not yet available.

No release date is announced.

## 🛠️ Development

Development setup instructions will be added when the initial application scaffold is committed.

Planned contributor setup:

1. Install the supported Node.js and pnpm versions.
2. Clone the repository.
3. Install dependencies.
4. Configure local environment variables using the documented example file.
5. Run the development and test scripts.

> **Note:** The commands above are a future setup outline, not currently executable instructions.

## 🤝 Contributing

Contribution guidelines will be published when the development workflow is established.

Before opening a pull request:
- Check existing issues and discussions.
- Keep changes focused and documented.
- Include tests for behavior changes where applicable.
- Never commit API keys, credentials, or private project data.

## 🐛 Issues & Feature Requests

Found a problem or have an idea?

- **Bug reports:** [Open an issue](https://github.com/onlyvel/ForgeUi/issues/new)
- **Feature requests:** [Open an issue](https://github.com/onlyvel/ForgeUi/issues/new)

Please include clear reproduction steps, expected behavior, actual behavior, and relevant screenshots or logs.

## 📄 License

**License: TBD.** A license will be selected before public distribution. Until a license is added to the repository, all rights are reserved by the copyright holder.

## 🙌 Acknowledgements

ForgeUi is an independent project focused on Minecraft Bedrock UI development. Minecraft is a trademark of Microsoft. ForgeUi is not affiliated with or endorsed by Microsoft or Mojang.

---

<p align="center">
  <strong>ForgeUi</strong>
  <br />
  <sub>Design. Build. Preview. Export.</sub>
</p>
