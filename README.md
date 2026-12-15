<div align="center">

  <img src="assets/forgeui-banner.svg" alt="ForgeUi — Minecraft Bedrock UI Development Platform" width="100%" />

  <h1>ForgeUi</h1>
  <p><strong>The creative workspace for Minecraft Bedrock UI.</strong></p>
  <p>Design visually. Edit the source. Preview your work. Build resource packs.</p>

  <p>
    <a href="#-what-is-forgeui">About</a> ·
    <a href="#-capabilities">Capabilities</a> ·
    <a href="#-workspace">Workspace</a> ·
    <a href="#-roadmap">Roadmap</a> ·
    <a href="#-project-status">Status</a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/STATUS-EARLY%20DEVELOPMENT-C47A45?style=for-the-badge" alt="Early development" />
    <img src="https://img.shields.io/badge/PLATFORM-WEB%20%2B%20DESKTOP-34495E?style=for-the-badge" alt="Web and desktop" />
    <img src="https://img.shields.io/badge/TARGET-MINECRAFT%20BEDROCK-527A62?style=for-the-badge" alt="Minecraft Bedrock" />
  </p>
  <p><em>One workspace. Multiple ways to create. Built around the Bedrock UI ecosystem.</em></p>

</div>

---

## 🔨 What is ForgeUi?

**ForgeUi** is a planned, AI-powered development environment for creating custom user interfaces for **Minecraft Bedrock Edition**.

It brings visual design tools, source-code editing, reusable components, project-aware AI assistance, preview tools, and resource-pack export into one workspace.

Start from a template, arrange components visually, edit the underlying code, or ask an AI assistant to help. ForgeUi aims to keep the entire workflow connected to the same project.

> **Our direction:** make Minecraft Bedrock UI creation more accessible without limiting the control available to experienced creators.

## ✦ Capabilities

The following describes the intended product scope. These are planned capabilities, not a claim that they are already implemented.

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>◈ Hybrid Editor</h3>
      <p>Move between visual design and direct source editing.</p>
      <ul>
        <li>Visual canvas and drag-and-drop</li>
        <li>Code editor with syntax support</li>
        <li>Layers and properties inspector</li>
        <li>Shared project state</li>
        <li>Undo, redo, and recovery</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>◉ Live Preview</h3>
      <p>Inspect interface changes while you work.</p>
      <ul>
        <li>Live browser preview</li>
        <li>Resolution and layout simulation</li>
        <li>Interactive control simulation</li>
        <li>Validation and diagnostics</li>
        <li>Bedrock compatibility checks</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>▦ Creative Library</h3>
      <p>Start quickly, reuse work, and build your own toolkit.</p>
      <ul>
        <li>Ready-to-use templates</li>
        <li>Reusable UI components</li>
        <li>Function and preset library</li>
        <li>Custom component creation</li>
        <li>Project asset management</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>✧ AI Assistant</h3>
      <p>Bring AI into the actual development workflow.</p>
      <ul>
        <li>Multiple AI provider support</li>
        <li>Custom API key and Base URL</li>
        <li>Model selection and connection testing</li>
        <li>Project-aware generation and editing</li>
        <li>MCP tools with permission controls</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>⇧ Import & Export</h3>
      <p>Work with project files and prepare usable outputs.</p>
      <ul>
        <li>Import existing UI projects</li>
        <li>Export raw source files</li>
        <li>Resource-pack structure generation</li>
        <li>.mcpack packaging</li>
        <li>Pre-export validation</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>⌘ Web & Desktop</h3>
      <p>A consistent workflow across supported platforms.</p>
      <ul>
        <li>Web-first development</li>
        <li>Desktop app planned</li>
        <li>Shared core engine</li>
        <li>Consistent project format</li>
        <li>Future extension ecosystem</li>
      </ul>
    </td>
  </tr>
</table>

## ⌘ Workspace

ForgeUi is planned around a connected workspace rather than a collection of isolated tools.

~~~text
┌──────────────────────────────────────────────────────────────┐
│ ForgeUi     Project     Edit     View     Tools      Export  │
├──────────────┬──────────────────────────────┬────────────────┤
│              │                              │                │
│  PROJECT     │       DESIGN CANVAS          │  INSPECTOR     │
│              │                              │                │
│  ▾ ui        │       Live UI preview        │  Properties    │
│    ▸ screens │                              │  Layout        │
│    ▸ assets  │       [ UI components ]      │  Appearance    │
│              │                              │  Behaviour     │
├──────────────┴──────────────────────────────┴────────────────┤
│  VISUAL  |  CODE  |  PREVIEW  |  DIAGNOSTICS  |  AI ASSISTANT │
└──────────────────────────────────────────────────────────────┘
~~~

<sub>Conceptual layout only. This is not an application screenshot.</sub>

### Two editing workflows, one project

- **Visual Mode** — build and arrange interfaces with visual tools.
- **Code Mode** — work directly with the underlying files.
- **Hybrid Mode** — use both workflows without maintaining separate versions of the project.

## ✧ AI & Provider Flexibility

ForgeUi is planned to support user-configured AI services instead of locking everyone to a single provider.

| Provider / API type | Planned support |
|---|---|
| OpenAI | Provider integration |
| Anthropic | Provider integration |
| Google Gemini | Provider integration |
| OpenAI-compatible APIs | Custom Base URL and model |
| Other compatible endpoints | Subject to API compatibility |

Users should be able to configure credentials, endpoint URLs, and models in the application. MCP will provide a separate tool-integration layer so AI assistants can interact with project files and ForgeUi capabilities through controlled operations.

**Security direction:** credentials must be handled through secure storage and protected server-side flows where applicable. API keys must never be written into exported resource packs or exposed in client logs.

## ◉ Preview Accuracy & Compatibility

A browser preview is useful, but it is not the Minecraft Bedrock engine. ForgeUi will distinguish between:

1. **Simulation** — visualizing layouts and interactions in the browser.
2. **Validation** — checking schemas, references, and known format constraints.
3. **In-game verification** — testing the resulting resource pack in Minecraft Bedrock.

The goal is a dependable preview and diagnostic workflow, with clear reporting whenever a behavior cannot be reproduced outside the game. Compatibility claims will be based on testing, not assumptions.

## 🧱 Product Principles

- **Bedrock-aware:** build around real formats, controls, and engine constraints.
- **One source of truth:** editor, preview, AI, and export share a common project model.
- **Honest diagnostics:** explain what passed, what failed, and what remains unverified.
- **Reliable output:** validate project structure before packaging.
- **Safe automation:** AI actions use explicit permissions and reviewable changes.
- **Maintainable by design:** modular architecture, documented interfaces, and automated tests.

## 🗺️ Roadmap

Development is planned in milestones. Scope and ordering may evolve as technical research and implementation progress.

| Milestone | Focus | Status |
|---|---|---|
| M1 | Core foundation and project architecture | Planned |
| M2 | Hybrid visual and code editor | Planned |
| M3 | Preview, validation, and compatibility | Planned |
| M4 | Templates, components, functions, and assets | Planned |
| M5 | AI providers, assistant, and MCP | Planned |
| M6 | Import, build, raw export, and .mcpack | Planned |
| M7 | Desktop app and extension ecosystem | Planned |
| M8 | Quality, security, documentation, and release | Planned |

## 🧰 Proposed Technology Direction

Technology choices are provisional until validated during implementation.

| Layer | Candidate |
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
| Schema validation | Zod |
| AI integration | Provider adapter architecture |
| Tool integration | Model Context Protocol |
| Testing | Vitest + Playwright |
| Desktop | Tauri |
| Hosting direction | Cloudflare |

## ◷ Project Status

**ForgeUi is currently in the planning and repository-foundation stage.**

At this stage, the repository contains project documentation and branding assets. The application shell, editor, preview engine, AI integrations, and export pipeline are not yet implemented.

No public release date is available. Roadmap entries should be treated as plans until working implementations and tests are published.

## 🤝 Contributing

Contribution guidelines and the development setup will be added when the initial application scaffold is ready.

For now, you can help by:
- Opening a focused feature request.
- Reporting documentation issues.
- Sharing Bedrock UI format references and reproducible findings.
- Discussing design and architecture proposals.

Please do not submit credentials, API keys, private project files, or other sensitive information.

## 🐛 Issues & Discussions

Have an idea or found a problem?

- [Report a bug](https://github.com/onlyvel/ForgeUi/issues/new)
- [Request a feature](https://github.com/onlyvel/ForgeUi/issues/new)

Include context, expected behavior, actual behavior, and reproduction details whenever possible.

## 📄 License

**License: not selected yet.** Until a license file is added, the project remains subject to the default copyright terms. Do not assume the repository is open source under a permissive license.

## ⚖️ Disclaimer

ForgeUi is an independent project and is not affiliated with, endorsed by, or sponsored by Mojang Studios or Microsoft. Minecraft is a trademark of Microsoft.

---

<div align="center">
  <img src="assets/forgeui-banner.svg" alt="ForgeUi anvil mark" width="180" />
  <h3>ForgeUi</h3>
  <p><strong>Design. Build. Preview. Export.</strong></p>
  <sub>Forging better UI workflows for Minecraft Bedrock.</sub>
  <br /><br />
  <a href="https://github.com/onlyvel/ForgeUi">Repository</a> ·
  <a href="https://github.com/onlyvel/ForgeUi/issues">Issues</a>
</div>
