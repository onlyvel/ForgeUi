import { useEffect, useMemo, useState } from "react";

type ProjectFile = { name: string; path: string; kind: string; content: string };

const starterFiles: ProjectFile[] = [
  { name: "hud_screen.json", path: "ui/hud_screen.json", kind: "JSON UI", content: `{
  "namespace": "forgeui",
  "root_panel": {
    "type": "panel",
    "size": ["100%", "100%"],
    "controls": [
      {
        "my_label": {
          "type": "label",
          "text": "Hello, Bedrock!",
          "color": "#FFFFFF",
          "anchor_from": "center",
          "anchor_to": "center"
        }
      }
    ]
  }
}` },
  { name: "ui_defs.json", path: "ui/ui_defs.json", kind: "JSON", content: `{
  "ui_defs": [
    "ui/hud_screen.json"
  ]
}` },
  { name: "manifest.json", path: "manifest.json", kind: "Manifest", content: `{
  "format_version": 2,
  "header": {
    "name": "My ForgeUi Project",
    "description": "A Minecraft Bedrock UI project",
    "uuid": "00000000-0000-4000-8000-000000000001",
    "version": [1, 0, 0],
    "min_engine_version": [1, 21, 0]
  },
  "modules": [
    {
      "type": "resources",
      "uuid": "00000000-0000-4000-8000-000000000002",
      "version": [1, 0, 0]
    }
  ]
}` },
];

function Icon({ children }: { children: string }) {
  return <span className="ui-icon" aria-hidden="true">{children}</span>;
}

function App() {
  const [activeView, setActiveView] = useState("Workspace");
  const [activeFile, setActiveFile] = useState(starterFiles[0].path);
  const [files, setFiles] = useState(starterFiles);
  const [selectedElementIndex, setSelectedElementIndex] = useState(0);
  const [projectName, setProjectName] = useState("My First UI");
  const [showPreview, setShowPreview] = useState(true);
  const [showInspector, setShowInspector] = useState(true);
  const [notice, setNotice] = useState("All changes are local to this browser session.");
  const [previewText, setPreviewText] = useState("Hello, Bedrock!");
  const [previewColor, setPreviewColor] = useState("#FFFFFF");
  const [zoom, setZoom] = useState(100);
  const [treeFilter, setTreeFilter] = useState("");
  const [saveState, setSaveState] = useState("LOCAL SESSION");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("forgeui.workspace.v1");
      if (saved) {
        const parsed = JSON.parse(saved) as { files?: ProjectFile[]; projectName?: string };
        if (Array.isArray(parsed.files) && parsed.files.length) setFiles(parsed.files);
        if (typeof parsed.projectName === "string") setProjectName(parsed.projectName);
        setSaveState("RESTORED");
        setNotice("Restored your previous local workspace.");
      }
    } catch {
      setNotice("A previous local workspace could not be restored.");
    }
  }, []);

  useEffect(() => {
    setSaveState("SAVING");
    const handle = window.setTimeout(() => {
      try {
        localStorage.setItem("forgeui.workspace.v1", JSON.stringify({ files, projectName }));
        setSaveState("SAVED LOCALLY");
      } catch {
        setSaveState("SAVE FAILED");
      }
    }, 350);
    return () => window.clearTimeout(handle);
  }, [files, projectName]);

  const currentFile = files.find((file) => file.path === activeFile) ?? files[0];
  const lineCount = currentFile.content.split("\n").length;
  const previewLabels = collectLabelElements(currentFile.content);
  const uiTreeElements = collectUiTreeElements(currentFile.content);
  const selectedLabel = previewLabels[Math.min(selectedElementIndex, Math.max(0, previewLabels.length - 1))];
  const visibleFiles = files.filter((file) => (file.path + " " + file.kind).toLowerCase().includes(treeFilter.toLowerCase()));
  const isJson = currentFile.name.endsWith(".json");
  const validation = useMemo(() => {
    if (!isJson) return { label: "Text file", detail: "No JSON validation needed", ok: true };
    try {
      JSON.parse(currentFile.content);
      return { label: "Valid JSON", detail: "Syntax check passed", ok: true };
    } catch (error) {
      return { label: "JSON issue", detail: error instanceof Error ? error.message : "Invalid JSON", ok: false };
    }
  }, [currentFile, isJson]);

  function updateCurrentFile(value: string) {
    setFiles((previous) => previous.map((file) => file.path === activeFile ? { ...file, content: value } : file));
    setNotice("Unsaved changes in " + currentFile.name);
  }

  function addLabelToJson() {
    try {
      const parsed: unknown = JSON.parse(currentFile.content);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        setNotice("The active JSON must have an object at its root.");
        return;
      }
      const root = parsed as Record<string, unknown>;
      let panel = root.root_panel;
      if (!panel || typeof panel !== "object" || Array.isArray(panel)) {
        setNotice("No root_panel found. Open hud_screen.json to add a label.");
        return;
      }
      const panelRecord = panel as Record<string, unknown>;
      if (!Array.isArray(panelRecord.controls)) panelRecord.controls = [];
      const controls = panelRecord.controls as unknown[];
      const existingNames = new Set<string>();
      const collectNames = (node: unknown) => {
        if (Array.isArray(node)) node.forEach(collectNames);
        else if (node && typeof node === "object") Object.entries(node as Record<string, unknown>).forEach(([key, value]) => { existingNames.add(key); collectNames(value); });
      };
      collectNames(parsed);
      let number = 1;
      while (existingNames.has("label_" + number)) number++;
      const key = "label_" + number;
      controls.push({ [key]: { type: "label", text: "New Label", color: "#FFFFFF", anchor_from: "center", anchor_to: "center" } });
      updateCurrentFile(JSON.stringify(parsed, null, 2));
      setSelectedElementIndex(collectLabelElements(JSON.stringify(parsed)).length - 1);
      setPreviewText("New Label");
      setPreviewColor("#FFFFFF");
      setNotice("Added " + key + " to " + currentFile.name);
    } catch {
      setNotice("Fix the JSON syntax before adding an element.");
    }
  }

  function updateLabelInJson(property: "text" | "color" | "anchor_from", value: string) {
    try {
      const parsed: unknown = JSON.parse(currentFile.content);
      let index = 0;
      let updated = false;
      const visit = (node: unknown): unknown => {
        if (Array.isArray(node)) return node.map(visit);
        if (node && typeof node === "object") {
          const record = node as Record<string, unknown>;
          if (record.type === "label") {
            const currentIndex = index++;
            if (currentIndex === selectedElementIndex) {
              updated = true;
              return { ...record, [property]: value };
            }
          }
          return Object.fromEntries(Object.entries(record).map(([key, child]) => [key, visit(child)]));
        }
        return node;
      };
      const next = visit(parsed);
      if (!updated) {
        setNotice("Selected label was not found in this JSON file.");
        return;
      }
      updateCurrentFile(JSON.stringify(next, null, 2));
      setNotice("Inspector updated " + property + " in " + currentFile.name);
    } catch {
      setNotice("Fix the JSON syntax before using the inspector.");
    }
  }

  useEffect(() => {
    try {
      const labels = collectLabelElements(currentFile.content);
      const label = labels[Math.min(selectedElementIndex, Math.max(0, labels.length - 1))];
      if (label) {
        if (typeof label.text === "string") setPreviewText(label.text);
        if (typeof label.color === "string" && /^#[0-9a-fA-F]{6}$/.test(label.color)) setPreviewColor(label.color);
      }
    } catch {
      // Keep the last valid preview while the user edits incomplete JSON.
    }
  }, [activeFile, currentFile.content, selectedElementIndex]);

  function addFile() {
    const name = window.prompt("New file name", "new_screen.json");
    if (!name) return;
    const cleanName = name.trim().replace(/^\/+/, "");
    if (!cleanName || files.some((file) => file.name === cleanName || file.path === "ui/" + cleanName)) {
      setNotice("A file with that name already exists.");
      return;
    }
    const file = { name: cleanName, path: "ui/" + cleanName, kind: cleanName.endsWith(".json") ? "JSON" : "File", content: "{\n  \n}" };
    setFiles((previous) => [...previous, file]);
    setActiveFile(file.path);
    setNotice("Created " + cleanName);
  }

  function downloadProject() {
    const payload = files.map((file) => file.path + "\n" + file.content).join("\n\n");
    const blob = new Blob([payload], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = projectName.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-source.txt";
    anchor.click();
    URL.revokeObjectURL(url);
    setNotice("Source bundle downloaded. This is not an .mcpack build yet.");
  }

  return (
    <div className="forge-app">
      <aside className="rail">
        <a className="rail-brand" href="/" aria-label="ForgeUi"><Anvil /></a>
        <div className="rail-divider" />
        {[
          ["Workspace", "▦"], ["Projects", "▤"], ["Library", "◇"], ["Settings", "⚙"]
        ].map(([label, icon]) => (
          <button key={label} className={activeView === label ? "rail-button selected" : "rail-button"} onClick={() => { setActiveView(label); setNotice(label === "Workspace" ? "Editor workspace ready." : label + " section is part of the next build milestone."); }} title={label}>
            <Icon>{icon}</Icon><span>{label}</span>
          </button>
        ))}
        <div className="rail-spacer" />
        <div className="rail-avatar">V</div>
      </aside>

      <main className="workbench">
        <header className="workbench-topbar">
          <div className="topbar-brand"><span className="mini-anvil"><Anvil /></span><strong>ForgeUi</strong><span className="topbar-slash">/</span><span className="topbar-project">Workspace</span></div>
          <div className="topbar-actions">
            <span className="save-state"><i /> {saveState}</span>
            <button className="topbar-button" onClick={() => setShowPreview((value) => !value)}>{showPreview ? "Hide preview" : "Show preview"}</button>
            <button className="topbar-button" onClick={() => { try { localStorage.setItem("forgeui.workspace.v1", JSON.stringify({ files, projectName })); setSaveState("SAVED LOCALLY"); setNotice("Workspace saved to this browser."); } catch { setSaveState("SAVE FAILED"); } }}>Save</button>
            <button className="export-button" onClick={downloadProject}><Icon>↓</Icon> Export source</button>
          </div>
        </header>

        {activeView !== "Workspace" ? (
          <section className="empty-view">
            <span className="section-kicker">FORGEUI WORKSHOP</span>
            <h1>{activeView}</h1>
            <p>This section is planned for a later milestone. The editor workspace is available now.</p>
            <button className="primary-button" onClick={() => setActiveView("Workspace")}>Return to workspace</button>
          </section>
        ) : (
          <>
            <div className="project-toolbar">
              <div className="project-title-wrap"><span className="crumb-muted">PROJECT</span><input aria-label="Project name" value={projectName} onChange={(event) => setProjectName(event.target.value)} /><span className="project-badge">BEDROCK UI</span></div>
              <div className="toolbar-right"><span className="notice-text">{notice}</span><button className="icon-button" onClick={addFile} title="Add file">＋</button></div>
            </div>

            <div className={showPreview ? "editor-layout" : "editor-layout preview-hidden"}>
              <aside className="file-panel">
                <div className="panel-heading"><span>EXPLORER</span><button onClick={addFile} title="New file">＋</button></div>
                <div className="explorer-search"><span>⌕</span><input value={treeFilter} onChange={(event) => setTreeFilter(event.target.value)} placeholder="Filter files..." aria-label="Filter project files" /></div><div className="project-tree"><div className="tree-root"><Icon>⌄</Icon><span>{projectName || "Untitled project"}</span></div>
                  <div className="tree-folder"><Icon>⌄</Icon><span>ui</span></div>
                  {visibleFiles.filter((file) => file.path.startsWith("ui/")).map((file) => <button key={file.path} className={activeFile === file.path ? "tree-file active" : "tree-file"} onClick={() => setActiveFile(file.path)}><Icon>{file.name.endsWith(".json") ? "{}" : "·"}</Icon>{file.name}</button>)}
                  {visibleFiles.filter((file) => !file.path.startsWith("ui/")).map((file) => <button key={file.path} className={activeFile === file.path ? "tree-file root-file active" : "tree-file root-file"} onClick={() => setActiveFile(file.path)}><Icon>▧</Icon>{file.name}</button>)}
                </div>
                <div className="element-tree">
                  <div className="element-tree-heading"><span>UI HIERARCHY</span><span>{uiTreeElements.length}</span></div>
                  {uiTreeElements.length ? uiTreeElements.map((element) => (
                    <button key={element.path} className={element.type === "label" && element.labelIndex === selectedElementIndex ? "element-tree-row selected" : "element-tree-row"} style={{ paddingLeft: 10 + element.depth * 12 }} onClick={() => {
                      if (element.type === "label" && element.labelIndex !== null) {
                        setSelectedElementIndex(element.labelIndex);
                        setNotice("Selected " + element.name + " from UI hierarchy.");
                      } else {
                        setNotice(element.name + " is visible in the hierarchy. Its inspector controls are not implemented yet.");
                      }
                    }}>
                      <span className={"element-type-icon type-" + element.type}>{element.type === "panel" ? "▣" : element.type === "label" ? "T" : element.type === "image" ? "▧" : element.type === "button" ? "▱" : "◇"}</span>
                      <span className="element-tree-name">{element.name}</span>
                      <span className="element-tree-type">{element.type}</span>
                    </button>
                  )) : <div className="element-tree-empty">No UI controls detected in this file.</div>}
                </div>
                <div className="explorer-foot"><span className="tiny-status" /> {files.length} files in project</div>
              </aside>

              <section className="code-panel">
                <div className="tab-strip"><div className="file-tab"><span className="json-mark">{isJson ? "{}" : "·"}</span>{currentFile.name}<span className="tab-close">×</span></div><span className="tab-path">{currentFile.path}</span></div>
                <div className="editor-toolbar"><span>{currentFile.kind}</span><div><span className={validation.ok ? "validation valid" : "validation invalid"}><i />{validation.label}</span><button onClick={() => { try { updateCurrentFile(JSON.stringify(JSON.parse(currentFile.content), null, 2)); setNotice("Formatted " + currentFile.name); } catch { setNotice("Cannot format: fix the JSON syntax first."); } }}>Format JSON</button></div></div>
                <div className="code-editor">
                  <div className="line-numbers" aria-hidden="true">{Array.from({ length: lineCount }, (_, index) => <span key={index}>{index + 1}</span>)}</div>
                  <textarea spellCheck={false} aria-label={"Code editor for " + currentFile.name} value={currentFile.content} onChange={(event) => updateCurrentFile(event.target.value)} />
                </div>
                <div className="editor-statusbar"><span>{currentFile.name}</span><span>{lineCount} lines <b>·</b> UTF-8 <b>·</b> {isJson ? "JSON" : "TEXT"}</span></div>
              </section>

              {showPreview && <section className="preview-panel">
                <div className="panel-heading"><span>PREVIEW</span><div className="preview-tools"><button onClick={() => setZoom((value) => Math.max(70, value - 10))}>−</button><span>{zoom}%</span><button onClick={() => setZoom((value) => Math.min(130, value + 10))}>＋</button></div></div>
                <div className="preview-subtitle">BROWSER SIMULATION <span>NOT IN-GAME</span></div>
                <div className="device-stage"><div className="game-screen" style={{ transform: "scale(" + zoom / 100 + ")" }}><div className="game-sky"><span className="sun" /><span className="cloud cloud-one" /><span className="cloud cloud-two" /><div className="block-hills" /></div><div className="game-hotbar"><span>◈</span><span>▣</span><span>▤</span><span>⌁</span><span>▧</span><span>◇</span><span>▦</span><span>◉</span><span>▣</span></div>{previewLabels.length > 0 ? previewLabels.map((label, index) => <button key={label.key + "-" + index} type="button" className={index === selectedElementIndex ? "preview-label selected" : "preview-label"} style={{ ...getLabelAnchorStyle(label.anchor_from), color: typeof label.color === "string" ? label.color : "#FFFFFF" }} onClick={() => { setSelectedElementIndex(index); setNotice("Selected " + label.key + " on canvas."); }} title={"Select " + label.key}>{typeof label.text === "string" ? label.text : label.key}</button>) : <div className="preview-empty">No label elements found</div>}</div></div>
                <div className="preview-legend"><i /> Simulated Bedrock screen <span>•</span> Visual placeholder</div>
              </section>}
              {showInspector && <aside className="inspector-panel">
                <div className="inspector-title"><span>INSPECTOR</span><button className="inspector-add" onClick={addLabelToJson} title="Add label">＋ Add label</button></div>
                <div className="inspector-content"><div className="inspector-section-heading">ELEMENT PROPERTIES</div><label>Selected element</label><select className="selected-element" value={selectedElementIndex} onChange={(event) => setSelectedElementIndex(Number(event.target.value))}>{collectLabelElements(currentFile.content).map((label, index) => <option key={label.key + index} value={index}>{label.key}</option>)}</select>
                  <label>Text content</label><input value={previewText} onChange={(event) => { setPreviewText(event.target.value); updateLabelInJson("text", event.target.value); }} />
                  <label>Anchor position</label><select className="selected-element" value={typeof selectedLabel?.anchor_from === "string" ? selectedLabel.anchor_from : "center"} onChange={(event) => updateLabelInJson("anchor_from", event.target.value)}>{["top_left","top_middle","top_right","left_middle","center","right_middle","bottom_left","bottom_middle","bottom_right"].map((anchor) => <option key={anchor} value={anchor}>{anchor.replaceAll("_", " ")}</option>)}</select><label>Text color</label><div className="color-control"><input type="color" value={previewColor} onChange={(event) => { setPreviewColor(event.target.value); updateLabelInJson("color", event.target.value); }} /><span>{previewColor.toUpperCase()}</span></div>
                  <div className="inspector-section-heading">ELEMENT INFO</div><div className="inspector-meta"><span>Type</span><strong>Label</strong><span>Element ID</span><strong>{selectedLabel?.key ?? "None selected"}</strong><span>Source</span><strong>{currentFile.name}</strong></div><div className="inspector-note">Properties update the JSON source and browser simulation together. Local autosave is enabled.</div>
                </div>
              </aside>}
            </div>

            <div className="bottom-dock">
              <div className="dock-left"><span className={validation.ok ? "dock-check" : "dock-error"}>{validation.ok ? "✓" : "!"}</span><strong>{validation.detail}</strong><span className="dock-divider" /><span>{files.length} project files</span></div>
              <div className="dock-right"><button onClick={() => setShowInspector((value) => !value)}>{showInspector ? "Hide inspector" : "Show inspector"}</button><span>CORE ENGINE PREVIEW</span></div>
            </div>

          </>
        )}
      </main>
    </div>
  );
}




type UiTreeElement = { name: string; type: string; path: string; depth: number; labelIndex: number | null };

function collectUiTreeElements(content: string): UiTreeElement[] {
  try {
    const parsed: unknown = JSON.parse(content);
    const result: UiTreeElement[] = [];
    let labelIndex = 0;
    const visit = (node: unknown, depth: number, path: string) => {
      if (Array.isArray(node)) {
        node.forEach((child, index) => visit(child, depth, path + "." + index));
        return;
      }
      if (!node || typeof node !== "object") return;
      const record = node as Record<string, unknown>;
      if (typeof record.type === "string") {
        const type = record.type.toLowerCase();
        const name = path.split(".").filter(Boolean).pop() || type;
        const currentLabelIndex = type === "label" ? labelIndex++ : null;
        result.push({ name, type, path, depth, labelIndex: currentLabelIndex });
        Object.entries(record).forEach(([key, value]) => {
          if (key !== "type") visit(value, depth + 1, path + "." + key);
        });
        return;
      }
      Object.entries(record).forEach(([key, value]) => visit(value, depth, path ? path + "." + key : key));
    };
    visit(parsed, 0, "");
    return result;
  } catch {
    return [];
  }
}

function getLabelAnchorStyle(anchor: unknown): Record<string, string> {
  const positions: Record<string, Record<string, string>> = {
    top_left: { left: "8%", top: "8%", transform: "none", textAlign: "left" },
    top_middle: { left: "50%", top: "8%", transform: "translateX(-50%)", textAlign: "center" },
    top_right: { right: "8%", top: "8%", transform: "none", textAlign: "right" },
    left_middle: { left: "8%", top: "50%", transform: "translateY(-50%)", textAlign: "left" },
    center: { left: "50%", top: "50%", transform: "translate(-50%, -50%)", textAlign: "center" },
    right_middle: { right: "8%", top: "50%", transform: "translateY(-50%)", textAlign: "right" },
    bottom_left: { left: "8%", bottom: "18%", transform: "none", textAlign: "left" },
    bottom_middle: { left: "50%", bottom: "18%", transform: "translateX(-50%)", textAlign: "center" },
    bottom_right: { right: "8%", bottom: "18%", transform: "none", textAlign: "right" },
  };
  const key = typeof anchor === "string" ? anchor : "center";
  return { left: "auto", right: "auto", top: "auto", bottom: "auto", ... (positions[key] ?? positions.center) };
}

function collectLabelElements(content: string): Array<Record<string, unknown> & { key: string }> {
  try {
    const parsed: unknown = JSON.parse(content);
    const labels: Array<Record<string, unknown> & { key: string }> = [];
    const visit = (node: unknown, path: string) => {
      if (Array.isArray(node)) {
        node.forEach((child, index) => visit(child, path ? path + "." + index : String(index)));
      } else if (node && typeof node === "object") {
        const record = node as Record<string, unknown>;
        if (record.type === "label") labels.push({ ...record, key: path.split(".").pop() || "Label" });
        Object.entries(record).forEach(([key, child]) => visit(child, path ? path + "." + key : key));
      }
    };
    visit(parsed, "");
    return labels;
  } catch {
    return [];
  }
}

function Anvil() {
  return <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M7 10h34l-4 9H12L7 10Z" /><path d="M13 22h22l-4 8H17l-4-8Z" /><path d="M19 33h10l-2 6h-6l-2-6Z" /></svg>;
}

export default App;
