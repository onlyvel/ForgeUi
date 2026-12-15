import { useEffect, useMemo, useRef, useState, type ChangeEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import JSZip from "jszip";

type ProjectFile = { name: string; path: string; kind: string; content: string };
type WorkspaceProject = { id: string; name: string; files: ProjectFile[]; activeFile: string; updatedAt: number };
type ForgePreferences = { theme: "dark" | "light"; defaultResolution: string; autosaveDelay: number; snapToGrid: boolean; showLineNumbers: boolean; wordWrap: boolean; showCanvasGrid: boolean };
const DEFAULT_PREFERENCES: ForgePreferences = { theme: "dark", defaultResolution: "16:9", autosaveDelay: 450, snapToGrid: false, showLineNumbers: true, wordWrap: false, showCanvasGrid: true };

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


const TEXTURE_DB_NAME = "forgeui-assets";
const TEXTURE_STORE_NAME = "textures";

function openTextureDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(TEXTURE_DB_NAME, 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(TEXTURE_STORE_NAME)) database.createObjectStore(TEXTURE_STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open texture storage."));
  });
}

async function readStoredTextures(projectId: string): Promise<Record<string, string>> {
  const database = await openTextureDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(TEXTURE_STORE_NAME, "readonly");
    const store = transaction.objectStore(TEXTURE_STORE_NAME);
    const request = store.get(projectId);
    request.onerror = () => { database.close(); reject(request.error ?? new Error("Could not read texture storage.")); };
    request.onsuccess = () => {
      if (request.result && typeof request.result === "object") {
        database.close();
        resolve(request.result as Record<string, string>);
        return;
      }
      const legacyRequest = store.get("all");
      legacyRequest.onerror = () => { database.close(); reject(legacyRequest.error ?? new Error("Could not read legacy texture storage.")); };
      legacyRequest.onsuccess = () => {
        const legacy = legacyRequest.result && typeof legacyRequest.result === "object" ? legacyRequest.result as Record<string, string> : {};
        if (!Object.keys(legacy).length) {
          database.close();
          resolve({});
          return;
        }
        const migration = database.transaction(TEXTURE_STORE_NAME, "readwrite");
        migration.objectStore(TEXTURE_STORE_NAME).put(legacy, projectId);
        migration.objectStore(TEXTURE_STORE_NAME).delete("all");
        migration.oncomplete = () => { database.close(); resolve(legacy); };
        migration.onerror = () => { database.close(); reject(migration.error ?? new Error("Could not migrate texture storage.")); };
      };
    };
  });
}

async function writeStoredTextures(projectId: string, assets: Record<string, string>): Promise<void> {
  const database = await openTextureDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(TEXTURE_STORE_NAME, "readwrite");
    transaction.objectStore(TEXTURE_STORE_NAME).put(assets, projectId);
    transaction.oncomplete = () => { database.close(); resolve(); };
    transaction.onerror = () => { database.close(); reject(transaction.error ?? new Error("Could not save texture storage.")); };
    transaction.onabort = () => { database.close(); reject(transaction.error ?? new Error("Texture storage transaction was cancelled.")); };
  });
}

function Icon({ children }: { children: string }) {
  return <span className="ui-icon" aria-hidden="true">{children}</span>;
}

const bedrockTemplates = [
  {
    id: "minimal_hud",
    name: "Minimal HUD",
    description: "A quiet centered status label with a compact backing panel.",
    content: JSON.stringify({ namespace: "forgeui", root_panel: { type: "panel", size: ["100%", "100%"], controls: [{ status_backing: { type: "panel", size: [220, 42], anchor_from: "top_middle", anchor_to: "top_middle", offset: [0, 24], controls: [{ status_text: { type: "label", text: "STATUS · READY", color: "#FFFFFF", anchor_from: "center", anchor_to: "center" } }] } }] } }, null, 2)
  },
  {
    id: "action_bar",
    name: "Action Bar",
    description: "A bottom-centered action strip with three labeled button placeholders.",
    content: JSON.stringify({ namespace: "forgeui", root_panel: { type: "panel", size: ["100%", "100%"], controls: [{ action_bar: { type: "panel", size: [360, 54], anchor_from: "bottom_middle", anchor_to: "bottom_middle", offset: [0, -28], controls: [{ action_one: { type: "button", size: [96, 36], anchor_from: "left_middle", anchor_to: "left_middle", offset: [10, 0], controls: [{ action_one_label: { type: "label", text: "ACTION 1", color: "#FFFFFF", anchor_from: "center", anchor_to: "center" } }] } }, { action_two: { type: "button", size: [96, 36], anchor_from: "center", anchor_to: "center", controls: [{ action_two_label: { type: "label", text: "ACTION 2", color: "#FFFFFF", anchor_from: "center", anchor_to: "center" } }] } }, { action_three: { type: "button", size: [96, 36], anchor_from: "right_middle", anchor_to: "right_middle", offset: [-10, 0], controls: [{ action_three_label: { type: "label", text: "ACTION 3", color: "#FFFFFF", anchor_from: "center", anchor_to: "center" } }] } }] } }] } }, null, 2)
  },
  {
    id: "toast_notice",
    name: "Toast Notice",
    description: "A top-right notification card with title and supporting text.",
    content: JSON.stringify({ namespace: "forgeui", root_panel: { type: "panel", size: ["100%", "100%"], controls: [{ notification: { type: "panel", size: [280, 76], anchor_from: "top_right", anchor_to: "top_right", offset: [-24, 24], controls: [{ notification_title: { type: "label", text: "NEW NOTIFICATION", color: "#FF9A75", anchor_from: "top_left", anchor_to: "top_left", offset: [14, 12] } }, { notification_body: { type: "label", text: "Your message appears here.", color: "#FFFFFF", anchor_from: "top_left", anchor_to: "top_left", offset: [14, 40] } }] } }] } }, null, 2)
  },
  {
    id: "status_panel",
    name: "Status Panel",
    description: "A left-side information panel with three editable status rows.",
    content: JSON.stringify({ namespace: "forgeui", root_panel: { type: "panel", size: ["100%", "100%"], controls: [{ player_status: { type: "panel", size: [230, 124], anchor_from: "left_middle", anchor_to: "left_middle", offset: [24, 0], controls: [{ status_heading: { type: "label", text: "PLAYER STATUS", color: "#FF9A75", anchor_from: "top_left", anchor_to: "top_left", offset: [14, 12] } }, { status_health: { type: "label", text: "Health     100%", color: "#FFFFFF", anchor_from: "top_left", anchor_to: "top_left", offset: [14, 44] } }, { status_energy: { type: "label", text: "Energy      85%", color: "#FFFFFF", anchor_from: "top_left", anchor_to: "top_left", offset: [14, 70] } }, { status_level: { type: "label", text: "Level          12", color: "#FFFFFF", anchor_from: "top_left", anchor_to: "top_left", offset: [14, 96] } }] } }] } }, null, 2)
  }
];

const bedrockComponents = [
  {
    "id": "status_card",
    "name": "Status Card",
    "category": "DISPLAY",
    "description": "Compact panel with a title and supporting status.",
    "node": {
      "type": "panel",
      "size": [
        240,
        76
      ],
      "background_color": "#292D32",
      "anchor_from": "center",
      "anchor_to": "center",
      "controls": [
        {
          "status_title": {
            "type": "label",
            "text": "SYSTEM STATUS",
            "color": "#F16436",
            "font_size": 12,
            "anchor_from": "top_left",
            "anchor_to": "top_left",
            "offset": [
              14,
              12
            ]
          }
        },
        {
          "status_value": {
            "type": "label",
            "text": "All systems operational",
            "color": "#FFFFFF",
            "font_size": 16,
            "anchor_from": "top_left",
            "anchor_to": "top_left",
            "offset": [
              14,
              38
            ]
          }
        }
      ]
    }
  },
  {
    "id": "action_button",
    "name": "Action Button",
    "category": "INTERACTION",
    "description": "Button control with a centered label.",
    "node": {
      "type": "button",
      "size": [
        148,
        42
      ],
      "background_color": "#F16436",
      "anchor_from": "center",
      "anchor_to": "center",
      "controls": [
        {
          "action_label": {
            "type": "label",
            "text": "CLICK TO ACTION",
            "color": "#FFFFFF",
            "font_size": 12,
            "anchor_from": "center",
            "anchor_to": "center"
          }
        }
      ]
    }
  },
  {
    "id": "section_heading",
    "name": "Section Heading",
    "category": "TYPOGRAPHY",
    "description": "A clear heading with a small accent subtitle.",
    "node": {
      "type": "panel",
      "size": [
        280,
        54
      ],
      "anchor_from": "center",
      "anchor_to": "center",
      "controls": [
        {
          "section_title": {
            "type": "label",
            "text": "SECTION TITLE",
            "color": "#FFFFFF",
            "font_size": 18,
            "anchor_from": "top_left",
            "anchor_to": "top_left",
            "offset": [
              0,
              0
            ]
          }
        },
        {
          "section_subtitle": {
            "type": "label",
            "text": "A short supporting description",
            "color": "#B8BEC5",
            "font_size": 11,
            "anchor_from": "top_left",
            "anchor_to": "top_left",
            "offset": [
              0,
              28
            ]
          }
        }
      ]
    }
  },
  {
    "id": "divider",
    "name": "Divider",
    "category": "LAYOUT",
    "description": "A thin horizontal separator line.",
    "node": {
      "type": "panel",
      "size": [
        260,
        2
      ],
      "background_color": "#777F88",
      "anchor_from": "center",
      "anchor_to": "center"
    }
  },
  {
    "id": "progress_meter",
    "name": "Progress Meter",
    "category": "DISPLAY",
    "description": "A progress track with a filled portion and percentage label.",
    "node": {
      "type": "panel",
      "size": [
        250,
        38
      ],
      "anchor_from": "center",
      "anchor_to": "center",
      "controls": [
        {
          "progress_track": {
            "type": "panel",
            "size": [
              250,
              8
            ],
            "background_color": "#41474E",
            "anchor_from": "top_left",
            "anchor_to": "top_left",
            "offset": [
              0,
              0
            ],
            "controls": [
              {
                "progress_fill": {
                  "type": "panel",
                  "size": [
                    160,
                    8
                  ],
                  "background_color": "#F16436"
                }
              }
            ]
          }
        },
        {
          "progress_text": {
            "type": "label",
            "text": "PROGRESS     64%",
            "color": "#FFFFFF",
            "font_size": 11,
            "anchor_from": "top_left",
            "anchor_to": "top_left",
            "offset": [
              0,
              17
            ]
          }
        }
      ]
    }
  },
  {
    "id": "notice_banner",
    "name": "Notice Banner",
    "category": "FEEDBACK",
    "description": "A highlighted notification strip with a message.",
    "node": {
      "type": "panel",
      "size": [
        300,
        58
      ],
      "background_color": "#3A2A24",
      "anchor_from": "center",
      "anchor_to": "center",
      "controls": [
        {
          "notice_title": {
            "type": "label",
            "text": "NOTICE",
            "color": "#F58A62",
            "font_size": 12,
            "anchor_from": "top_left",
            "anchor_to": "top_left",
            "offset": [
              12,
              8
            ]
          }
        },
        {
          "notice_message": {
            "type": "label",
            "text": "Your changes have been saved.",
            "color": "#FFFFFF",
            "font_size": 12,
            "anchor_from": "top_left",
            "anchor_to": "top_left",
            "offset": [
              12,
              30
            ]
          }
        }
      ]
    }
  }
] as const;

function App() {
  const [activeView, setActiveView] = useState("Workspace");
  const [mobilePanel, setMobilePanel] = useState("code");
  const [activeFile, setActiveFile] = useState(starterFiles[0].path);
  const [files, setFiles] = useState(starterFiles);
  const [textureAssets, setTextureAssets] = useState<Record<string, string>>({});
  const [textureStorageReady, setTextureStorageReady] = useState(false);
  const [showAssets, setShowAssets] = useState(false);
  const [assetFilter, setAssetFilter] = useState("");
  const [assetFilterMode, setAssetFilterMode] = useState("all");
  const [showValidationDetails, setShowValidationDetails] = useState(false);
  const [selectedAssetPath, setSelectedAssetPath] = useState("");
  const [assetDimensions, setAssetDimensions] = useState("Loading image dimensions…");
  const [selectedElementPath, setSelectedElementPath] = useState("root_panel.controls.0.my_label");
  const [selectedElementPaths, setSelectedElementPaths] = useState<string[]>(["root_panel.controls.0.my_label"]);
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [projectName, setProjectName] = useState("My First UI");
  const [workspaceProjects, setWorkspaceProjects] = useState<WorkspaceProject[]>([]);
  const [activeProjectId, setActiveProjectId] = useState("default");
  const [projectsReady, setProjectsReady] = useState(false);
  const [showWorkspaceManager, setShowWorkspaceManager] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [preferences, setPreferences] = useState<ForgePreferences>(DEFAULT_PREFERENCES);
  const [preferencesReady, setPreferencesReady] = useState(false);
  const [showProjectSettings, setShowProjectSettings] = useState(false);
  const [showExportCenter, setShowExportCenter] = useState(false);
  const [showImportCenter, setShowImportCenter] = useState(false);
  const [pendingArchive, setPendingArchive] = useState<File | null>(null);
  const [importReport, setImportReport] = useState<{ name: string; files: number; textures: number; unsupported: number; conflicts: number; hasManifest: boolean; uiFiles: number } | null>(null);
  const [packDescription, setPackDescription] = useState("A Minecraft Bedrock UI project");
  const [packVersion, setPackVersion] = useState("1.0.0");
  const [minEngineVersion, setMinEngineVersion] = useState("1.21.0");
  const [headerUuid, setHeaderUuid] = useState("00000000-0000-4000-8000-000000000001");
  const [moduleUuid, setModuleUuid] = useState("00000000-0000-4000-8000-000000000002");


  const [showPreview, setShowPreview] = useState(true);
  const [showInspector, setShowInspector] = useState(true);
  const [notice, setNotice] = useState("All changes are local to this browser session.");
  const [zoom, setZoom] = useState(100);
  const [viewportPreset, setViewportPreset] = useState("16:9");
  const [showTemplates, setShowTemplates] = useState(false);
  const [showComponentLibrary, setShowComponentLibrary] = useState(false);
  const [componentFilter, setComponentFilter] = useState("ALL");
  const [previewFocus, setPreviewFocus] = useState(false);
  const [snapToGrid, setSnapToGrid] = useState(false);
  const [treeFilter, setTreeFilter] = useState("");
  const [saveState, setSaveState] = useState("LOCAL SESSION");
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);
  const lastHistoryAtRef = useRef(0);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const textureFileInputRef = useRef<HTMLInputElement | null>(null);
  const previewCanvasRef = useRef<HTMLDivElement | null>(null);
  const [previewScale, setPreviewScale] = useState(1);
  const previewResolution = viewportPreset === "16:10"
    ? { width: 1920, height: 1200 }
    : viewportPreset === "4:3"
      ? { width: 1600, height: 1200 }
      : viewportPreset === "21:9"
        ? { width: 2560, height: 1080 }
        : { width: 1920, height: 1080 };

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const measure = () => {
      const widthScale = canvas.clientWidth / previewResolution.width;
      const heightScale = canvas.clientHeight / previewResolution.height;
      setPreviewScale(Math.max(0.01, Math.min(widthScale, heightScale)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [previewResolution.width, previewResolution.height, previewFocus, mobilePanel, showPreview]);

  useEffect(() => {
    if (!projectsReady) return;
    let cancelled = false;
    setTextureStorageReady(false);
    readStoredTextures(activeProjectId).then((assets) => {
      if (!cancelled) setTextureAssets(assets);
    }).catch(() => {
      if (!cancelled) setNotice("Texture storage could not be restored. You can re-import your project ZIP.");
    }).finally(() => {
      if (!cancelled) setTextureStorageReady(true);
    });
    return () => { cancelled = true; };
  }, [activeProjectId, projectsReady]);

  useEffect(() => {
    if (!textureStorageReady || !projectsReady) return;
    const handle = window.setTimeout(() => {
      writeStoredTextures(activeProjectId, textureAssets).then(() => {
        setNotice((current) => current.includes("Texture storage") ? "Texture assets restored and saved locally." : current);
      }).catch(() => setNotice("Texture storage is full or unavailable. Export a source ZIP to keep a backup."));
    }, 500);
    return () => window.clearTimeout(handle);
  }, [textureAssets, textureStorageReady, activeProjectId, projectsReady]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("forgeui.preferences.v1");
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<ForgePreferences>;
        const next = { ...DEFAULT_PREFERENCES, ...parsed };
        if (["dark", "light"].includes(String(next.theme))) setPreferences(next as ForgePreferences);
      }
    } catch { setNotice("Editor preferences could not be restored. Defaults are active."); }
    finally { setPreferencesReady(true); }
  }, []);

  useEffect(() => {
    if (!preferencesReady) return;
    try { localStorage.setItem("forgeui.preferences.v1", JSON.stringify(preferences)); }
    catch { setNotice("Preferences could not be saved in this browser."); }
  }, [preferences, preferencesReady]);

  useEffect(() => {
    setSnapToGrid(preferences.snapToGrid);
    setViewportPreset(preferences.defaultResolution);
  }, [preferences.snapToGrid, preferences.defaultResolution]);

  useEffect(() => {
    try {
      const savedProjects = localStorage.getItem("forgeui.projects.v1");
      if (savedProjects) {
        const parsed = JSON.parse(savedProjects) as { projects?: WorkspaceProject[]; activeProjectId?: string };
        if (Array.isArray(parsed.projects) && parsed.projects.length) {
          const safeProjects = parsed.projects.filter((item) => item && typeof item.id === "string" && typeof item.name === "string" && Array.isArray(item.files) && item.files.length);
          if (safeProjects.length) {
            const active = safeProjects.find((item) => item.id === parsed.activeProjectId) ?? safeProjects[0];
            setWorkspaceProjects(safeProjects);
            setActiveProjectId(active.id);
            setProjectName(active.name);
            setFiles(active.files);
            setActiveFile(active.files.some((file) => file.path === active.activeFile) ? active.activeFile : active.files[0].path);
            setSaveState("RESTORED");
            setNotice("Restored " + safeProjects.length + " local project(s).");
          }
        }
      } else {
        const legacy = localStorage.getItem("forgeui.workspace.v1");
        let legacyProject: { files?: ProjectFile[]; projectName?: string } = {};
        if (legacy) legacyProject = JSON.parse(legacy) as { files?: ProjectFile[]; projectName?: string };
        const initialFiles = Array.isArray(legacyProject.files) && legacyProject.files.length ? legacyProject.files : starterFiles;
        const initialName = typeof legacyProject.projectName === "string" ? legacyProject.projectName : "My First UI";
        const initial: WorkspaceProject = { id: "project-" + crypto.randomUUID(), name: initialName, files: initialFiles, activeFile: initialFiles[0].path, updatedAt: Date.now() };
        setWorkspaceProjects([initial]);
        setActiveProjectId(initial.id);
        setProjectName(initial.name);
        setFiles(initial.files);
        setActiveFile(initial.activeFile);
        setNotice("Your previous workspace was added to Workspace Manager.");
      }
    } catch {
      setNotice("Saved projects could not be restored. Your current session remains available.");
    } finally {
      setProjectsReady(true);
    }
  }, []);

  useEffect(() => {
    if (!projectsReady) return;
    setSaveState("SAVING");
    const handle = window.setTimeout(() => {
      try {
        const updated = workspaceProjects.map((project) => project.id === activeProjectId
          ? { ...project, name: projectName, files, activeFile, updatedAt: Date.now() }
          : project);
        const activeExists = updated.some((project) => project.id === activeProjectId);
        const nextProjects = activeExists ? updated : [{ id: activeProjectId, name: projectName, files, activeFile, updatedAt: Date.now() }, ...updated];
        setWorkspaceProjects(nextProjects);
        localStorage.setItem("forgeui.projects.v1", JSON.stringify({ projects: nextProjects, activeProjectId }));
        localStorage.setItem("forgeui.workspace.v1", JSON.stringify({ files, projectName }));
        setSaveState("SAVED LOCALLY");
      } catch {
        setSaveState("SAVE FAILED");
        setNotice("Project storage is full or unavailable. Export a Source ZIP backup.");
      }
    }, preferences.autosaveDelay);
    return () => window.clearTimeout(handle);
  }, [files, projectName, activeFile, activeProjectId, projectsReady, preferences.autosaveDelay]);

  const filesRef = useRef(files);
  filesRef.current = files;
  const currentFile = files.find((file) => file.path === activeFile) ?? files[0];
  const textureUsage = useMemo(() => analyzeTextureUsage(files, textureAssets), [files, textureAssets]);
  const filteredTextureEntries = Object.entries(textureAssets).filter(([path]) => path.toLowerCase().includes(assetFilter.toLowerCase()) && (assetFilterMode === "all" || (assetFilterMode === "unused" ? (textureUsage.assetUsage[path] ?? 0) === 0 : (textureUsage.assetUsage[path] ?? 0) > 0)));
  const exportReport = useMemo(() => {
    const checks: { title: string; detail: string; status: "PASS" | "WARN" | "FAIL" }[] = [];
    const manifestFile = files.find((file) => file.path === "manifest.json");
    if (!manifestFile) {
      checks.push({ title: "Resource pack manifest", detail: "Root manifest.json is missing.", status: "FAIL" });
    } else {
      try {
        const manifest = JSON.parse(manifestFile.content) as Record<string, unknown>;
        const header = manifest.header && typeof manifest.header === "object" ? manifest.header as Record<string, unknown> : null;
        const modules = Array.isArray(manifest.modules) ? manifest.modules : [];
        checks.push({ title: "Manifest JSON", detail: "manifest.json parses successfully.", status: "PASS" });
        checks.push({ title: "Header and modules", detail: header && modules.length ? "Header and at least one module are present." : "Add a header and at least one module.", status: header && modules.length ? "PASS" : "FAIL" });
        const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        const headerUuid = header?.uuid;
        const moduleUuids = modules.map((module) => module && typeof module === "object" ? (module as Record<string, unknown>).uuid : null);
        const uuids = [headerUuid, ...moduleUuids];
        const validUuids = uuids.every((value) => typeof value === "string" && (value === "00000000-0000-4000-8000-000000000001" || value === "00000000-0000-4000-8000-000000000002" || uuidPattern.test(value)));
        checks.push({ title: "Manifest UUIDs", detail: validUuids ? "UUID values look valid; starter placeholders are replaced during export." : "One or more UUID values are invalid.", status: validUuids ? "PASS" : "FAIL" });
      } catch {
        checks.push({ title: "Manifest JSON", detail: "manifest.json contains invalid JSON.", status: "FAIL" });
      }
    }
    const paths = files.map((file) => file.path.replace(/\\/g, "/").replace(/^\/+/, ""));
    const duplicates = paths.filter((path, index) => paths.indexOf(path) !== index);
    const unsafe = paths.some((path) => !path || path.split("/").some((segment) => !segment || segment === "." || segment === ".."));
    checks.push({ title: "Project file paths", detail: unsafe ? "One or more file paths are invalid." : duplicates.length ? "Duplicate file paths were found." : files.length + " project files have unique, safe paths.", status: unsafe || duplicates.length ? "FAIL" : "PASS" });
    let invalidJson = 0;
    let uiDocuments = 0;
    for (const file of files.filter((item) => item.path.toLowerCase().endsWith(".json"))) {
      try {
        const parsed = JSON.parse(file.content);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed) && "root_panel" in parsed) {
          uiDocuments += 1;
          if (!validateUiDocument(parsed, textureAssets).every((hint) => !hint.startsWith("ERROR:"))) invalidJson += 1;
        }
      } catch { invalidJson += 1; }
    }
    checks.push({ title: "JSON documents", detail: invalidJson ? invalidJson + " JSON file(s) need correction." : "All " + files.filter((file) => file.path.toLowerCase().endsWith(".json")).length + " JSON file(s) parse successfully.", status: invalidJson ? "FAIL" : "PASS" });
    checks.push({ title: "UI document review", detail: uiDocuments ? uiDocuments + " UI document(s) detected. Preview validation is a guide, not an official Bedrock schema check." : "No UI document with root_panel was detected.", status: uiDocuments ? "WARN" : "WARN" });
    const collisions = Object.keys(textureAssets).filter((path) => paths.includes(path));
    checks.push({ title: "Texture assets", detail: collisions.length ? collisions.length + " texture path(s) conflict with project files." : Object.keys(textureAssets).length + " imported texture asset(s); no path conflicts.", status: collisions.length ? "FAIL" : "PASS" });
    return checks;
  }, [files, textureAssets]);
  const lineCount = currentFile.content.split("\n").length;
  const uiTreeElements = collectUiTreeElements(currentFile.content);
  const selectedTreeElement = uiTreeElements.find((element) => element.path === selectedElementPath) ?? uiTreeElements.find((element) => element.type === "label") ?? uiTreeElements[0];
  const selectedNode = selectedTreeElement ? getNodeAtPath(currentFile.content, selectedTreeElement.path) : null;
  const parentOfElement = (path: string) => {
    const marker = path.lastIndexOf(".controls.");
    return marker < 0 ? path : path.slice(0, marker);
  };
  const multiSelectionParent = selectedElementPaths.length > 1
    && selectedElementPaths.every((path) => parentOfElement(path) === parentOfElement(selectedElementPaths[0]));
  const visibleFiles = files.filter((file) => (file.path + " " + file.kind).toLowerCase().includes(treeFilter.toLowerCase()));
  const isJson = currentFile.name.endsWith(".json");
  const isUiDocument = useMemo(() => {
    if (!isJson) return false;
    try {
      const parsed: unknown = JSON.parse(currentFile.content);
      return !!parsed && typeof parsed === "object" && !Array.isArray(parsed) && "root_panel" in parsed;
    } catch {
      return false;
    }
  }, [currentFile, isJson]);
  const validation = useMemo(() => {
    if (!isJson) return { label: "Text file", detail: "No JSON validation needed", ok: true, warnings: [] as string[] };
    try {
      const parsed: unknown = JSON.parse(currentFile.content);
      const warnings = isUiDocument ? validateUiDocument(parsed, textureAssets) : [];
      return {
        label: warnings.some((item) => item.startsWith("ERROR:")) ? "Validation errors" : warnings.length ? "Needs review" : "Valid JSON",
        detail: warnings.length ? warnings.length + " validation finding(s)" : isUiDocument ? "Syntax and UI structure passed" : "JSON syntax passed",
        ok: !warnings.some((item) => item.startsWith("ERROR:")),
        warnings
      };
    } catch (error) {
      return {
        label: "JSON issue",
        detail: error instanceof Error ? error.message : "Invalid JSON",
        ok: false,
        warnings: [] as string[]
      };
    }
  }, [currentFile, isJson, isUiDocument, textureAssets]);

  function openProjectSettings() {
    const manifestFile = files.find((file) => file.path === "manifest.json");
    if (manifestFile) {
      try {
        const manifest = JSON.parse(manifestFile.content) as Record<string, unknown>;
        const header = manifest.header && typeof manifest.header === "object" ? manifest.header as Record<string, unknown> : {};
        if (typeof header.name === "string") setProjectName(header.name);
        if (typeof header.description === "string") setPackDescription(header.description);
        if (Array.isArray(header.version) && header.version.length === 3) setPackVersion(header.version.join("."));
        if (Array.isArray(header.min_engine_version) && header.min_engine_version.length === 3) setMinEngineVersion(header.min_engine_version.join("."));
        if (typeof header.uuid === "string") setHeaderUuid(header.uuid);
        const firstModule = Array.isArray(manifest.modules) ? manifest.modules[0] : null;
        if (firstModule && typeof firstModule === "object" && !Array.isArray(firstModule) && typeof (firstModule as Record<string, unknown>).uuid === "string") setModuleUuid((firstModule as Record<string, unknown>).uuid as string);
      } catch {
        setNotice("manifest.json is invalid. Fix its JSON before editing metadata.");
      }
    }
    setShowProjectSettings(true);
  }

  function applyProjectSettings() {
    const manifestFile = files.find((file) => file.path === "manifest.json");
    if (!manifestFile) {
      setNotice("Add a root manifest.json before editing pack metadata.");
      setShowProjectSettings(false);
      return;
    }
    const parseVersion = (value: string): number[] | null => {
      const parts = value.trim().split(".");
      if (parts.length !== 3 || parts.some((part) => !/^\d+$/.test(part))) return null;
      const numbers = parts.map(Number);
      return numbers.every((part) => Number.isSafeInteger(part) && part >= 0) ? numbers : null;
    };
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    const version = parseVersion(packVersion);
    const engine = parseVersion(minEngineVersion);
    if (!projectName.trim() || !packDescription.trim() || !version || !engine || !uuidPattern.test(headerUuid) || !uuidPattern.test(moduleUuid)) {
      setNotice("Check the project name, description, UUIDs, and three-part versions (for example 1.21.0).");
      return;
    }
    try {
      const manifest = JSON.parse(manifestFile.content) as Record<string, unknown>;
      if (!manifest.header || typeof manifest.header !== "object" || Array.isArray(manifest.header)) throw new Error("Manifest header is missing.");
      const header = manifest.header as Record<string, unknown>;
      header.name = projectName.trim();
      header.description = packDescription.trim();
      header.version = version;
      header.min_engine_version = engine;
      header.uuid = headerUuid;
      if (Array.isArray(manifest.modules)) {
        manifest.modules = manifest.modules.map((module) => module && typeof module === "object" && !Array.isArray(module)
          ? { ...(module as Record<string, unknown>), version, ...(manifest.modules && manifest.modules.indexOf(module) === 0 ? { uuid: moduleUuid } : {}) }
          : module);
      }
      setFiles((previous) => previous.map((file) => file.path === manifestFile.path ? { ...file, content: JSON.stringify(manifest, null, 2) } : file));
      setProjectName(projectName.trim());
      setShowProjectSettings(false);
      setNotice("Project metadata updated in manifest.json.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not update manifest.json.");
    }
  }

  function createFromTemplate(template: { id: string; name: string; description: string; content: string }) {
    const basePath = "ui/" + template.id + ".json";
    let path = basePath;
    let suffix = 2;
    while (files.some((file) => file.path === path)) {
      path = "ui/" + template.id + "_" + suffix++ + ".json";
    }
    const nextFile: ProjectFile = {
      name: path.split("/").pop() ?? template.id + ".json",
      path,
      kind: "JSON UI",
      content: template.content
    };
    setFiles((previous) => [...previous, nextFile]);
    setActiveFile(path);
    setSelectedElementPath("root_panel");
    setSelectedElementPaths(["root_panel"]);
    setUndoStack([]);
    setRedoStack([]);
    setShowTemplates(false);
    setMobilePanel("code");
    setNotice("Created " + nextFile.name + " from " + template.name + ". Your existing files were kept.");
  }

  function selectElement(path: string, additive = false) {
    const next = !additive ? [path] : selectedElementPaths.includes(path)
      ? selectedElementPaths.filter((item) => item !== path)
      : [...selectedElementPaths, path];
    setSelectedElementPaths(next);
    setSelectedElementPath(next[next.length - 1] ?? "root_panel");
  }

  function alignSelection(axis: "x" | "y") {
    if (selectedElementPaths.length < 2 || !multiSelectionParent) return;
    try {
      const parsed: unknown = JSON.parse(currentFile.content);
      const nodes = selectedElementPaths.map((path) => getMutableNodeAtPath(parsed, path.split(".")));
      if (nodes.some((node) => !node || typeof node !== "object" || Array.isArray(node))) return;
      const first = nodes[0] as Record<string, unknown>;
      const firstOffset = Array.isArray(first.offset) ? first.offset : [0, 0];
      const target = Number.parseFloat(String(firstOffset[axis === "x" ? 0 : 1] ?? 0)) || 0;
      nodes.forEach((node) => {
        const record = node as Record<string, unknown>;
        const offset = Array.isArray(record.offset) ? [...record.offset] : [0, 0];
        offset[axis === "x" ? 0 : 1] = target;
        record.offset = offset;
      });
      updateCurrentFile(JSON.stringify(parsed, null, 2));
      setNotice("Aligned " + selectedElementPaths.length + " elements on " + axis.toUpperCase() + ".");
    } catch {
      setNotice("Fix the JSON syntax before aligning elements.");
    }
  }

  function openProjectFile(path: string) {
    setActiveFile(path);
    setSelectedElementPath("root_panel");
    setSelectedElementPaths(["root_panel"]);
    setUndoStack([]);
    setRedoStack([]);
    lastHistoryAtRef.current = 0;
    setNotice("Opened " + path);
  }

  function updateCurrentFile(value: string) {
    if (value === currentFile.content) return;
    const now = Date.now();
    if (now - lastHistoryAtRef.current > 450) {
      setUndoStack((previous) => [...previous, currentFile.content].slice(-50));
    }
    lastHistoryAtRef.current = now;
    setRedoStack([]);
    setFiles((previous) => previous.map((file) => file.path === activeFile ? { ...file, content: value } : file));
    setNotice("Unsaved changes in " + currentFile.name);
  }

  function undoEdit() {
    if (!undoStack.length) return;
    const previousContent = undoStack[undoStack.length - 1];
    setUndoStack((previous) => previous.slice(0, -1));
    setRedoStack((previous) => [...previous, currentFile.content].slice(-50));
    setFiles((previous) => previous.map((file) => file.path === activeFile ? { ...file, content: previousContent } : file));
    setSelectedElementPath("root_panel");
    setSelectedElementPaths(["root_panel"]);
    lastHistoryAtRef.current = 0;
    setNotice("Undo applied to " + currentFile.name);
  }

  function redoEdit() {
    if (!redoStack.length) return;
    const nextContent = redoStack[redoStack.length - 1];
    setRedoStack((previous) => previous.slice(0, -1));
    setUndoStack((previous) => [...previous, currentFile.content].slice(-50));
    setFiles((previous) => previous.map((file) => file.path === activeFile ? { ...file, content: nextContent } : file));
    setSelectedElementPath("root_panel");
    setSelectedElementPaths(["root_panel"]);
    lastHistoryAtRef.current = 0;
    setNotice("Redo applied to " + currentFile.name);
  }

  function addElementToJson(type: "panel" | "label" | "image" | "button") {
    try {
      const parsed: unknown = JSON.parse(currentFile.content);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        setNotice("The active JSON must have an object at its root.");
        return;
      }
      const root = parsed as Record<string, unknown>;
      const rootPanel = root.root_panel;
      if (!rootPanel || typeof rootPanel !== "object" || Array.isArray(rootPanel)) {
        setNotice("No root_panel found. Open a UI JSON file with root_panel first.");
        return;
      }

      let targetPanelPath = "root_panel";
      let panel = rootPanel;
      const selectedPanel = getMutableNodeAtPath(parsed, selectedElementPath.split("."));
      if (selectedPanel && typeof selectedPanel === "object" && !Array.isArray(selectedPanel)
        && (selectedPanel as Record<string, unknown>).type === "panel") {
        panel = selectedPanel;
        targetPanelPath = selectedElementPath;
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
      const prefix = type;
      while (existingNames.has(prefix + "_" + number)) number++;
      const key = prefix + "_" + number;
      const defaults: Record<string, unknown> = {
        panel: { type: "panel", size: ["100%", "100%"], controls: [] },
        label: { type: "label", text: "New Label", color: "#FFFFFF", anchor_from: "center", anchor_to: "center" },
        image: { type: "image", texture: "textures/ui/unknown", size: [32, 32], anchor_from: "center", anchor_to: "center" },
        button: { type: "button", size: [100, 32], controls: [{ button_label: { type: "label", text: "Button", color: "#FFFFFF", anchor_from: "center", anchor_to: "center" } }] }
      };
      controls.push({ [key]: defaults[type] });
      const nextContent = JSON.stringify(parsed, null, 2);
      updateCurrentFile(nextContent);
      const newPath = targetPanelPath + ".controls." + (controls.length - 1) + "." + key;
      setSelectedElementPath(newPath);
      setSelectedElementPaths([newPath]);
      setNotice("Added " + key + " inside " + targetPanelPath.split(".").pop() + ". Properties may need adapting to the target Bedrock UI schema.");
    } catch {
      setNotice("Fix the JSON syntax before adding an element.");
    }
  }

  function insertLibraryComponent(component: typeof bedrockComponents[number]) {
    try {
      const parsed: unknown = JSON.parse(currentFile.content);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) { setNotice("The active JSON must have an object at its root."); return; }
      const root = parsed as Record<string, unknown>;
      const rootPanel = root.root_panel;
      if (!rootPanel || typeof rootPanel !== "object" || Array.isArray(rootPanel)) { setNotice("Open a UI JSON file containing root_panel first."); return; }
      let targetPath = "root_panel";
      let target: unknown = rootPanel;
      const selected = getMutableNodeAtPath(parsed, selectedElementPath.split("."));
      if (selected && typeof selected === "object" && !Array.isArray(selected) && (selected as Record<string, unknown>).type === "panel") {
        target = selected;
        targetPath = selectedElementPath;
      }
      const panel = target as Record<string, unknown>;
      if (!Array.isArray(panel.controls)) panel.controls = [];
      const existing = new Set<string>();
      const collect = (value: unknown) => {
        if (Array.isArray(value)) value.forEach(collect);
        else if (value && typeof value === "object") Object.entries(value as Record<string, unknown>).forEach(([key, child]) => { existing.add(key); collect(child); });
      };
      collect(parsed);
      const base = component.id;
      let key = base;
      let suffix = 2;
      while (existing.has(key)) key = base + "_" + suffix++;
      const clone = JSON.parse(JSON.stringify(component.node)) as Record<string, unknown>;
      const renameChildren = (value: unknown) => {
        if (Array.isArray(value)) value.forEach(renameChildren);
        else if (value && typeof value === "object") Object.entries(value as Record<string, unknown>).forEach(([childKey, child]) => {
          if (child && typeof child === "object" && !Array.isArray(child)) {
            const record = value as Record<string, unknown>;
            const unique = childKey + "_" + key;
            delete record[childKey];
            record[unique] = child;
            renameChildren(child);
          }
        });
      };
      renameChildren(clone.controls);
      (panel.controls as unknown[]).push({ [key]: clone });
      updateCurrentFile(JSON.stringify(parsed, null, 2));
      const newPath = targetPath + ".controls." + ((panel.controls as unknown[]).length - 1) + "." + key;
      setSelectedElementPath(newPath);
      setSelectedElementPaths([newPath]);
      setShowComponentLibrary(false);
      setMobilePanel("code");
      setNotice("Inserted " + component.name + " into " + targetPath + ".");
    } catch {
      setNotice("Fix the JSON syntax before inserting a component.");
    }
  }

  function reorderSelectedLayer(direction: -1 | 1) {
    if (!selectedElementPath || selectedElementPath === "root_panel") return;
    try {
      const parsed: unknown = JSON.parse(currentFile.content);
      const segments = selectedElementPath.split(".");
      const controlsIndex = segments.lastIndexOf("controls");
      if (controlsIndex < 0 || controlsIndex + 1 >= segments.length) return;
      const arrayPath = segments.slice(0, controlsIndex + 1);
      const parent = getMutableNodeAtPath(parsed, arrayPath);
      const itemIndex = Number(segments[controlsIndex + 1]);
      if (!Array.isArray(parent) || !Number.isInteger(itemIndex)) return;
      const nextIndex = itemIndex + direction;
      if (nextIndex < 0 || nextIndex >= parent.length) {
        setNotice(direction < 0 ? "This element is already at the back of its layer stack." : "This element is already at the front of its layer stack.");
        return;
      }
      [parent[itemIndex], parent[nextIndex]] = [parent[nextIndex], parent[itemIndex]];
      updateCurrentFile(JSON.stringify(parsed, null, 2));
      const nextPath = segments.slice();
      nextPath[controlsIndex + 1] = String(nextIndex);
      const path = nextPath.join(".");
      setSelectedElementPath(path);
      setSelectedElementPaths([path]);
      setNotice(direction < 0 ? "Sent element backward." : "Brought element forward.");
    } catch {
      setNotice("Fix the JSON syntax before changing layer order.");
    }
  }

  function nudgeSelectedElement(deltaX: number, deltaY: number) {
    if (!selectedElementPath || selectedElementPath === "root_panel") return;
    try {
      const parsed: unknown = JSON.parse(currentFile.content);
      const node = getMutableNodeAtPath(parsed, selectedElementPath.split("."));
      if (!node || typeof node !== "object" || Array.isArray(node)) return;
      const record = node as Record<string, unknown>;
      const offset = Array.isArray(record.offset) ? record.offset : [0, 0];
      const x = Number.parseFloat(String(offset[0] ?? 0)) || 0;
      const y = Number.parseFloat(String(offset[1] ?? 0)) || 0;
      const nextX = x + deltaX;
      const nextY = y + deltaY;
      record.offset = snapToGrid
        ? [Math.round(nextX / 8) * 8, Math.round(nextY / 8) * 8]
        : [Math.round(nextX * 100) / 100, Math.round(nextY * 100) / 100];
      updateCurrentFile(JSON.stringify(parsed, null, 2));
      setNotice("Moved element by " + deltaX + ", " + deltaY + " UI units.");
    } catch {
      setNotice("Fix the JSON syntax before positioning elements.");
    }
  }

  function moveElementBy(path: string, deltaX: number, deltaY: number) {
    if (!deltaX && !deltaY) return;
    try {
      const parsed: unknown = JSON.parse(currentFile.content);
      const node = getMutableNodeAtPath(parsed, path.split("."));
      if (!node || typeof node !== "object" || Array.isArray(node)) return;
      const record = node as Record<string, unknown>;
      const offset = Array.isArray(record.offset) ? record.offset : [0, 0];
      const currentX = Number.parseFloat(String(offset[0] ?? 0)) || 0;
      const currentY = Number.parseFloat(String(offset[1] ?? 0)) || 0;
      const scale = 100 / (zoom * previewScale);
      const nextX = currentX + deltaX * scale;
      const nextY = currentY + deltaY * scale;
      record.offset = snapToGrid
        ? [Math.round(nextX / 8) * 8, Math.round(nextY / 8) * 8]
        : [Math.round(nextX * 100) / 100, Math.round(nextY * 100) / 100];
      updateCurrentFile(JSON.stringify(parsed, null, 2));
    } catch {
      setNotice("Fix the JSON syntax before moving elements.");
    }
  }

  function resizeElementBy(path: string, deltaX: number, deltaY: number) {
    if (!deltaX && !deltaY) return;
    try {
      const parsed: unknown = JSON.parse(currentFile.content);
      const node = getMutableNodeAtPath(parsed, path.split("."));
      if (!node || typeof node !== "object" || Array.isArray(node)) return;
      const record = node as Record<string, unknown>;
      const size = Array.isArray(record.size) ? [...record.size] : null;
      if (!size) return;
      const readDimension = (value: unknown): number | null => {
        if (typeof value === "number" && Number.isFinite(value)) return value;
        if (typeof value === "string" && /^-?\\d+(\\.\\d+)?(px)?$/.test(value.trim())) return Number.parseFloat(value);
        return null;
      };
      const width = readDimension(size[0]);
      const height = readDimension(size[1]);
      if (width === null || height === null) return;
      const scale = 100 / (zoom * previewScale);
      const nextWidth = Math.max(8, Math.round((width + deltaX * scale) * 100) / 100);
      const nextHeight = Math.max(8, Math.round((height + deltaY * scale) * 100) / 100);
      size[0] = typeof size[0] === "string" ? nextWidth + (size[0].trim().endsWith("px") ? "px" : "") : nextWidth;
      size[1] = typeof size[1] === "string" ? nextHeight + (size[1].trim().endsWith("px") ? "px" : "") : nextHeight;
      record.size = size;
      updateCurrentFile(JSON.stringify(parsed, null, 2));
    } catch {
      setNotice("Fix the JSON syntax before resizing elements.");
    }
  }

  function applyStylePreset(preset: { name: string; properties: Record<string, unknown>; label?: Record<string, unknown> }) {
    try {
      const parsed: unknown = JSON.parse(currentFile.content);
      let updated = false;
      const updateFirstLabel = (node: unknown): unknown => {
        if (Array.isArray(node)) return node.map(updateFirstLabel);
        if (!node || typeof node !== "object") return node;
        const record = node as Record<string, unknown>;
        if (record.type === "label") return { ...record, ...preset.label };
        return Object.fromEntries(Object.entries(record).map(([key, child]) => [key, updateFirstLabel(child)]));
      };
      const visit = (node: unknown, path: string): unknown => {
        if (Array.isArray(node)) return node.map((child, index) => visit(child, path ? path + "." + index : String(index)));
        if (!node || typeof node !== "object") return node;
        const record = node as Record<string, unknown>;
        if (path === selectedElementPath && typeof record.type === "string") {
          updated = true;
          const merged = { ...record, ...preset.properties };
          return preset.label ? updateFirstLabel(merged) : merged;
        }
        return Object.fromEntries(Object.entries(record).map(([key, child]) => [key, visit(child, path ? path + "." + key : key)]));
      };
      const next = visit(parsed, "");
      if (!updated) {
        setNotice("Selected element was not found in this JSON file.");
        return;
      }
      updateCurrentFile(JSON.stringify(next, null, 2));
      setNotice(preset.name + " preset applied.");
    } catch {
      setNotice("Fix the JSON syntax before applying a style preset.");
    }
  }

  function renameSelectedElement() {
    if (!selectedTreeElement || selectedTreeElement.path === "root_panel") {
      setNotice("The root panel name is fixed.");
      return;
    }
    const currentName = selectedTreeElement.name;
    const nextName = window.prompt("New component name", currentName)?.trim();
    if (!nextName || nextName === currentName) return;
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(nextName)) {
      setNotice("Use letters, numbers, and underscores. Names cannot start with a number.");
      return;
    }
    try {
      const parsed: unknown = JSON.parse(currentFile.content);
      const segments = selectedTreeElement.path.split(".");
      const key = segments.pop();
      const parent = getMutableNodeAtPath(parsed, segments);
      if (!key || !parent || typeof parent !== "object" || Array.isArray(parent)) {
        setNotice("This component name cannot be changed here.");
        return;
      }
      const record = parent as Record<string, unknown>;
      if (!(key in record)) return;
      if (nextName in record) {
        setNotice("A component with that name already exists in this container.");
        return;
      }
      record[nextName] = record[key];
      delete record[key];
      const nextPath = segments.concat(nextName).join(".");
      updateCurrentFile(JSON.stringify(parsed, null, 2));
      setSelectedElementPath(nextPath);
      setSelectedElementPaths([nextPath]);
      setNotice("Renamed component to " + nextName + ".");
    } catch {
      setNotice("Fix the JSON syntax before renaming a component.");
    }
  }

  function updateSelectedProperty(property: string, value: unknown) {
    try {
      const parsed: unknown = JSON.parse(currentFile.content);
      let updated = false;
      const visit = (node: unknown, path: string): unknown => {
        if (Array.isArray(node)) return node.map((child, index) => visit(child, path ? path + "." + index : String(index)));
        if (node && typeof node === "object") {
          const record = node as Record<string, unknown>;
          if (path === selectedElementPath && typeof record.type === "string") {
            updated = true;
            return { ...record, [property]: value };
          }
          return Object.fromEntries(Object.entries(record).map(([key, child]) => [key, visit(child, path ? path + "." + key : key)]));
        }
        return node;
      };
      const next = visit(parsed, "");
      if (!updated) {
        setNotice("Selected element was not found in this JSON file.");
        return;
      }
      updateCurrentFile(JSON.stringify(next, null, 2));
      setNotice("Updated " + property + " in " + currentFile.name);
    } catch {
      setNotice("Fix the JSON syntax before using the inspector.");
    }
  }

  function updateSelectedButtonLabel(value: string) {
    updateSelectedButtonLabelProperty("text", value);
  }

  function updateSelectedButtonLabelProperty(property: string, value: unknown) {
    try {
      const parsed: unknown = JSON.parse(currentFile.content);
      let updated = false;
      const updateLabels = (node: unknown): unknown => {
        if (Array.isArray(node)) return node.map(updateLabels);
        if (!node || typeof node !== "object") return node;
        const record = node as Record<string, unknown>;
        if (record.type === "label" && !updated) {
          updated = true;
          return { ...record, [property]: value };
        }
        return Object.fromEntries(Object.entries(record).map(([key, child]) => [key, updateLabels(child)]));
      };
      const visit = (node: unknown, path: string): unknown => {
        if (Array.isArray(node)) return node.map((child, index) => visit(child, path ? path + "." + index : String(index)));
        if (!node || typeof node !== "object") return node;
        const record = node as Record<string, unknown>;
        if (path === selectedElementPath && record.type === "button") {
          const next = JSON.parse(JSON.stringify(record)) as Record<string, unknown>;
          if (next.controls !== undefined) next.controls = updateLabels(next.controls);
          return next;
        }
        return Object.fromEntries(Object.entries(record).map(([key, child]) => [key, visit(child, path ? path + "." + key : key)]));
      };
      const next = visit(parsed, "");
      if (!updated) {
        setNotice("This button has no nested label to edit. Add a label control first.");
        return;
      }
      updateCurrentFile(JSON.stringify(next, null, 2));
      setNotice("Updated button label " + property + ".");
    } catch {
      setNotice("Fix the JSON syntax before editing the button label.");
    }
  }

  function removeOrDuplicateSelected(mode: "delete" | "duplicate") {
    if (!selectedTreeElement) { setNotice("Select an element first."); return; }
    if (selectedTreeElement.path === "root_panel") { setNotice("The root panel is the UI container and cannot be deleted or duplicated here."); return; }
    try {
      const parsed: unknown = JSON.parse(currentFile.content);
      const segments = selectedTreeElement.path.split(".");
      const parentSegments = segments.slice(0, -1);
      const targetKey = segments[segments.length - 1];
      const parent = getMutableNodeAtPath(parsed, parentSegments);
      if (!parent) { setNotice("Could not locate the selected element."); return; }
      if (Array.isArray(parent)) {
        const index = Number(targetKey);
        if (!Number.isInteger(index) || index < 0 || index >= parent.length) return;
        if (mode === "delete") {
          parent.splice(index, 1);
          setSelectedElementPath("root_panel");
          setSelectedElementPaths(["root_panel"]);
          setNotice("Element deleted.");
        } else {
          const clone = JSON.parse(JSON.stringify(parent[index]));
          parent.splice(index + 1, 0, clone);
          const duplicatePath = parentSegments.concat(String(index + 1), Object.keys(clone as object)[0] ?? "").join(".");
          setSelectedElementPath(duplicatePath);
          setSelectedElementPaths([duplicatePath]);
          setNotice("Element duplicated.");
        }
      } else if (typeof parent === "object") {
        const record = parent as Record<string, unknown>;
        if (!(targetKey in record)) return;
        if (mode === "delete") {
          delete record[targetKey];
          setSelectedElementPath("root_panel");
          setSelectedElementPaths(["root_panel"]);
          setNotice("Element deleted.");
        } else {
          const clone = JSON.parse(JSON.stringify(record[targetKey]));
          const base = targetKey + "_copy";
          let nextKey = base, suffix = 2;
          while (nextKey in record) nextKey = base + suffix++;
          record[nextKey] = clone;
          const duplicatePath = parentSegments.concat(nextKey).join(".");
          setSelectedElementPath(duplicatePath);
          setSelectedElementPaths([duplicatePath]);
          setNotice("Element duplicated as " + nextKey + ".");
        }
      }
      updateCurrentFile(JSON.stringify(parsed, null, 2));
    } catch { setNotice("Fix the JSON syntax before changing elements."); }
  }

  async function inspectProjectArchive(event: ChangeEvent<HTMLInputElement>) {
    const archiveFile = event.target.files?.[0];
    event.target.value = "";
    if (!archiveFile) return;
    if (archiveFile.size > 15 * 1024 * 1024) {
      setNotice("ZIP is too large. Import archives up to 15 MB.");
      return;
    }
    try {
      const archive = await JSZip.loadAsync(archiveFile);
      const supported = /\.(json|txt|js|ts|css|lang|md)$/i;
      const supportedImage = /\.(png|jpe?g|webp)$/i;
      const paths: string[] = [];
      let files = 0, textures = 0, unsupported = 0, hasManifest = false, uiFiles = 0;
      for (const [archivePath, entry] of Object.entries(archive.files)) {
        if (entry.dir) continue;
        const path = archivePath.replaceAll("\\", "/").replace(/^\/+/, "");
        const segments = path.split("/");
        if (!path || segments.some((segment) => !segment || segment === "." || segment === "..")) { unsupported++; continue; }
        if (supportedImage.test(path)) { textures++; paths.push(path); continue; }
        if (!supported.test(path)) { unsupported++; continue; }
        files++; paths.push(path);
        if (path === "manifest.json") hasManifest = true;
        if (path.toLowerCase().endsWith(".json")) {
          try { const data = JSON.parse(await entry.async("text")); if (data && typeof data === "object" && "root_panel" in data) uiFiles++; } catch { /* detailed validation happens after import */ }
        }
      }
      const existing = new Set(filesRef.current.map((file) => file.path));
      const conflicts = paths.filter((path) => existing.has(path)).length;
      setPendingArchive(archiveFile);
      setImportReport({ name: archiveFile.name, files, textures, unsupported, conflicts, hasManifest, uiFiles });
      setShowImportCenter(true);
    } catch (error) {
      setNotice(error instanceof Error ? "Could not inspect ZIP: " + error.message : "Could not read this ZIP archive.");
    }
  }

  async function importProjectArchive(event: ChangeEvent<HTMLInputElement>) {
    const archiveFile = event.target.files?.[0];
    event.target.value = "";
    if (!archiveFile) return;
    if (archiveFile.size > 15 * 1024 * 1024) {
      setNotice("ZIP is too large. Import archives up to 15 MB.");
      return;
    }
    try {
      const archive = await JSZip.loadAsync(archiveFile);
      const imported: ProjectFile[] = [];
      let skipped = 0;
      let totalTextSize = 0;
      let totalImageSize = 0;
      const importedTextures: Record<string, string> = {};
      const supported = /\.(json|txt|js|ts|css|lang|md)$/i;
      const supportedImage = /\.(png|jpe?g|webp)$/i;
      for (const [archivePath, entry] of Object.entries(archive.files)) {
        if (entry.dir) continue;
        const path = archivePath.replaceAll("\\", "/").replace(/^\/+/, "");
        const segments = path.split("/");
        if (!path || segments.some((segment) => !segment || segment === "." || segment === "..")) {
          skipped++;
          continue;
        }
        if (supportedImage.test(path)) {
          if (Object.keys(importedTextures).length >= 40) { skipped++; continue; }
          const base64 = await entry.async("base64");
          const imageSize = Math.floor(base64.length * 0.75);
          if (imageSize > 2000000 || totalImageSize + imageSize > 8000000) { skipped++; continue; }
          const extension = path.split(".").pop()?.toLowerCase();
          const mime = extension === "jpg" || extension === "jpeg" ? "image/jpeg" : extension === "webp" ? "image/webp" : "image/png";
          importedTextures[path] = "data:" + mime + ";base64," + base64;
          totalImageSize += imageSize;
          continue;
        }
        if (!supported.test(path)) {
          skipped++;
          continue;
        }
        if (imported.length >= 100) {
          skipped++;
          continue;
        }
        const content = await entry.async("text");
        if (content.length > 1_000_000 || totalTextSize + content.length > 5_000_000) {
          skipped++;
          continue;
        }
        totalTextSize += content.length;
        const name = segments[segments.length - 1];
        const extension = name.split(".").pop()?.toLowerCase() ?? "";
        imported.push({
          name,
          path,
          kind: extension === "json" ? "JSON" : extension.toUpperCase() || "File",
          content
        });
      }
      if (!imported.length) {
        setNotice("No supported text files were found in that ZIP archive.");
        return;
      }
      setFiles((previous) => {
        const byPath = new Map(previous.map((file) => [file.path, file]));
        imported.forEach((file) => byPath.set(file.path, file));
        return [...byPath.values()];
      });
      if (Object.keys(importedTextures).length) setTextureAssets((previous) => ({ ...previous, ...importedTextures }));
      const firstUi = imported.find((file) => file.path.endsWith(".json") && file.content.includes("root_panel"));
      const firstJson = imported.find((file) => file.path.endsWith(".json"));
      const first = firstUi ?? firstJson ?? imported[0];
      setActiveFile(first.path);
      setUndoStack([]);
      setRedoStack([]);
      lastHistoryAtRef.current = 0;
      setSelectedElementPath("root_panel");
      setSelectedElementPaths(["root_panel"]);
      setNotice("Imported " + imported.length + " text file(s) and " + Object.keys(importedTextures).length + " texture image(s)" + (skipped ? "; skipped " + skipped + " unsupported, oversized or unsafe file(s)." : "."));
    } catch (error) {
      setNotice(error instanceof Error ? "Could not import ZIP: " + error.message : "Could not read this ZIP archive.");
    }
  }

  async function importTextureFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
      setNotice("Choose a PNG, JPG, or WebP image.");
      return;
    }
    if (file.size > 2_000_000) {
      setNotice("Texture files must be 2 MB or smaller.");
      return;
    }
    const existingBytes = Object.values(textureAssets).reduce((total, source) => total + Math.floor(source.length * 0.75), 0);
    if (!selectedAssetPath && Object.keys(textureAssets).length >= 40) {
      setNotice("Texture library limit reached. Remove an asset before adding another.");
      return;
    }
    if (existingBytes + file.size > 8_000_000 && !(selectedAssetPath && textureAssets[selectedAssetPath])) {
      setNotice("Texture library is limited to 8 MB total. Remove an asset before adding another.");
      return;
    }
    const path = selectedAssetPath || "textures/" + file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setNotice("Could not read this texture image.");
        return;
      }
      setTextureAssets((previous) => ({ ...previous, [path]: reader.result as string }));
      setSelectedAssetPath(path);
      setAssetDimensions("Image loaded. Select the preview to inspect its dimensions.");
      setNotice((current) => current.includes("storage") ? current : "Texture updated: " + path);
    };
    reader.onerror = () => setNotice("Could not read this texture image.");
    reader.readAsDataURL(file);
  }

  function addFile() {
    const input = window.prompt("New file path (example: ui/screens/hud.json)", "ui/new_screen.json");
    if (!input) return;
    const path = input.trim().replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
    const segments = path.split("/");
    if (!path || segments.some((segment) => !segment || segment === "." || segment === "..") || files.some((file) => file.path === path)) {
      setNotice("Invalid path or a file already exists at that location.");
      return;
    }
    const name = segments[segments.length - 1];
    const file = { name, path, kind: name.endsWith(".json") ? "JSON" : "File", content: name.endsWith(".json") ? "{\n  \n}" : "" };
    setFiles((previous) => [...previous, file]);
    openProjectFile(file.path);
    setNotice("Created " + path);
  }

  function renameActiveFile() {
    const file = files.find((item) => item.path === activeFile);
    if (!file) return;
    const nextInput = window.prompt("Rename or move file", file.path);
    if (!nextInput) return;
    const nextPath = nextInput.trim().replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
    const segments = nextPath.split("/");
    if (!nextPath || segments.some((segment) => !segment || segment === "." || segment === "..") || files.some((item) => item.path === nextPath && item.path !== file.path)) {
      setNotice("Invalid path or destination already exists.");
      return;
    }
    const nextName = segments[segments.length - 1];
    setFiles((previous) => previous.map((item) => item.path === file.path ? { ...item, path: nextPath, name: nextName, kind: nextName.endsWith(".json") ? (item.kind === "JSON UI" ? "JSON UI" : "JSON") : item.kind } : item));
    setActiveFile(nextPath);
    setNotice("Moved or renamed file to " + nextPath);
  }

  function deleteActiveFile() {
    const file = files.find((item) => item.path === activeFile);
    if (!file) return;
    if (files.length <= 1) {
      setNotice("A project must keep at least one file.");
      return;
    }
    if (!window.confirm("Delete " + file.path + "? This cannot be undone.")) return;
    const remaining = files.filter((item) => item.path !== file.path);
    setFiles(remaining);
    setActiveFile(remaining[0].path);
    setUndoStack([]);
    setRedoStack([]);
    lastHistoryAtRef.current = 0;
    setSelectedElementPath("root_panel");
    setSelectedElementPaths(["root_panel"]);
    setNotice("Deleted " + file.path);
  }

  function createWorkspaceProject() {
    const name = "Untitled Project " + (workspaceProjects.length + 1);
    const id = "project-" + crypto.randomUUID();
    const next: WorkspaceProject = { id, name, files: JSON.parse(JSON.stringify(starterFiles)) as ProjectFile[], activeFile: starterFiles[0].path, updatedAt: Date.now() };
    setWorkspaceProjects((previous) => [...previous, next]);
    setActiveProjectId(id);
    setProjectName(name);
    setFiles(next.files);
    setActiveFile(next.activeFile);
    setTextureAssets({});
    setTextureStorageReady(false);
    setSelectedElementPath("root_panel");
    setSelectedElementPaths(["root_panel"]);
    setUndoStack([]);
    setRedoStack([]);
    setShowWorkspaceManager(false);
    setNotice("Created a new project workspace.");
  }

  function switchWorkspaceProject(project: WorkspaceProject) {
    setActiveProjectId(project.id);
    setProjectName(project.name);
    setFiles(project.files);
    setActiveFile(project.files.some((file) => file.path === project.activeFile) ? project.activeFile : project.files[0].path);
    setTextureAssets({});
    setTextureStorageReady(false);
    setSelectedElementPath("root_panel");
    setSelectedElementPaths(["root_panel"]);
    setUndoStack([]);
    setRedoStack([]);
    setShowWorkspaceManager(false);
    setNotice("Opened " + project.name + ".");
  }

  async function duplicateWorkspaceProject(project: WorkspaceProject) {
    const copy: WorkspaceProject = {
      ...project,
      id: "project-" + crypto.randomUUID(),
      name: project.name + " Copy",
      files: JSON.parse(JSON.stringify(project.files)) as ProjectFile[],
      updatedAt: Date.now()
    };
    try {
      const sourceAssets = project.id === activeProjectId ? textureAssets : await readStoredTextures(project.id);
      await writeStoredTextures(copy.id, sourceAssets);
      const nextProjects = [...workspaceProjects, copy];
      localStorage.setItem("forgeui.projects.v1", JSON.stringify({ projects: nextProjects, activeProjectId }));
      setWorkspaceProjects(nextProjects);
      setNotice("Duplicated " + project.name + " with its texture library.");
    } catch {
      setNotice("Could not duplicate this project safely. Original project and textures were left unchanged.");
    }
  }

  function renameWorkspaceProject(project: WorkspaceProject) {
    const nextName = window.prompt("Rename project", project.name)?.trim();
    if (!nextName || nextName === project.name) return;
    const nextProjects = workspaceProjects.map((item) => item.id === project.id ? { ...item, name: nextName, updatedAt: Date.now() } : item);
    setWorkspaceProjects(nextProjects);
    try { localStorage.setItem("forgeui.projects.v1", JSON.stringify({ projects: nextProjects, activeProjectId })); } catch { setNotice("Project storage is full. Export a Source ZIP backup."); return; }
    if (activeProjectId === project.id) setProjectName(nextName);
    setNotice("Renamed project to " + nextName + ".");
  }

  function deleteWorkspaceProject(project: WorkspaceProject) {
    if (workspaceProjects.length <= 1) {
      setNotice("Keep at least one project in Workspace Manager.");
      return;
    }
    if (!window.confirm("Delete " + project.name + "? Its saved project files cannot be recovered.")) return;
    const remaining = workspaceProjects.filter((item) => item.id !== project.id);
    setWorkspaceProjects(remaining);
    try { localStorage.setItem("forgeui.projects.v1", JSON.stringify({ projects: remaining, activeProjectId: activeProjectId === project.id ? remaining[0].id : activeProjectId })); } catch { setNotice("Project storage is full. Export a Source ZIP backup."); return; }
    if (activeProjectId === project.id) switchWorkspaceProject(remaining[0]);
    setNotice("Deleted " + project.name + ".");
  }

  async function downloadMcpack() {
    try {
      const zip = new JSZip();
      const seenPaths = new Set<string>();
      let manifestFound = false;
      const exportUiHints: string[] = [];

      for (const file of files) {
        const path = file.path.replace(/\\/g, "/").replace(/^\\/+/, "");
        if (path.toLowerCase().endsWith(".json")) {
          const jsonData: unknown = JSON.parse(file.content);
          if (jsonData && typeof jsonData === "object" && !Array.isArray(jsonData)
            && "root_panel" in jsonData) {
            exportUiHints.push(...validateUiDocument(jsonData, textureAssets).map((hint) => path + ": " + hint));
          }
        }
        const segments = path.split("/");
        if (!path || segments.some((segment) => !segment || segment === "." || segment === "..")) {
          throw new Error("Invalid file path: " + file.path);
        }
        if (seenPaths.has(path)) throw new Error("Duplicate file path: " + path);
        seenPaths.add(path);

        let fileContent = file.content;
        if (path === "manifest.json") {
          manifestFound = true;
          const manifest: unknown = JSON.parse(file.content);
          if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
            throw new Error("manifest.json must contain a JSON object.");
          }
          const record = manifest as Record<string, unknown>;
          const header = record.header && typeof record.header === "object" ? record.header as Record<string, unknown> : null;
          const modules = Array.isArray(record.modules) ? record.modules : [];
          if (!header || !modules.length) throw new Error("manifest.json needs a header and at least one module.");
          if (header.uuid === "00000000-0000-4000-8000-000000000001") header.uuid = crypto.randomUUID();
          if (typeof header.name !== "string" || !header.name.trim()) header.name = projectName || "ForgeUi Resource Pack";
          record.modules = modules.map((module) => {
            if (!module || typeof module !== "object" || Array.isArray(module)) return module;
            const entry = { ...(module as Record<string, unknown>) };
            if (entry.uuid === "00000000-0000-4000-8000-000000000002") entry.uuid = crypto.randomUUID();
            return entry;
          });
          fileContent = JSON.stringify(record, null, 2);
        }
        zip.file(path, fileContent);
      }

      for (const [assetPath, dataUrl] of Object.entries(textureAssets)) {
        const path = assetPath.replace(/\\/g, "/").replace(/^\\/+/, "");
        const segments = path.split("/");
        if (!path || segments.some((segment) => !segment || segment === "." || segment === "..")) {
          throw new Error("Invalid texture path: " + assetPath);
        }
        if (seenPaths.has(path)) throw new Error("Texture path conflicts with another pack file: " + path);
        const match = /^data:image\\/(png|jpeg|webp);base64,([a-zA-Z0-9+/=]+)$/.exec(dataUrl);
        if (!match) throw new Error("Unsupported texture data for " + assetPath);
        seenPaths.add(path);
        zip.file(path, match[2], { base64: true });
      }

      if (!manifestFound) throw new Error("Add a root manifest.json before exporting a .mcpack.");
      const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = projectName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + ".mcpack";
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice(exportUiHints.length
        ? "Resource pack exported with " + exportUiHints.length + " UI structure hint(s). Review Validate UI, then test in Minecraft Bedrock."
        : "Resource pack exported. Test it in Minecraft Bedrock to verify UI compatibility.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not export the resource pack.");
    }
  }

  async function downloadProject() {
    try {
      const zip = new JSZip();
      const seenPaths = new Set<string>();
      for (const file of files) {
        const path = file.path.replaceAll("\\", "/").replace(/^\/+/, "");
        const segments = path.split("/");
        if (!path || segments.some((segment) => !segment || segment === "." || segment === "..")) {
          throw new Error("Invalid source path: " + file.path);
        }
        if (seenPaths.has(path)) throw new Error("Duplicate source path: " + path);
        seenPaths.add(path);
        zip.file(path, file.content);
      }
      for (const [assetPath, dataUrl] of Object.entries(textureAssets)) {
        const path = assetPath.replace(/\\/g, "/").replace(/^\/+/, "");
        const match = /^data:image\/(png|jpeg|webp);base64,([a-zA-Z0-9+/=]+)$/.exec(dataUrl);
        if (!match) throw new Error("Unsupported texture data for " + assetPath);
        if (seenPaths.has(path)) throw new Error("Texture path conflicts with a project file: " + path);
        seenPaths.add(path);
        zip.file(path, match[2], { base64: true });
      }
      const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = projectName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-source.zip";
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice("Source ZIP downloaded with the original project folder structure.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not export the source project.");
    }
  }

  useEffect(() => {
    const handleWorkspaceKeys = (event: KeyboardEvent) => {
      const modifier = event.ctrlKey || event.metaKey;
      const target = event.target as HTMLElement | null;
      const editingText = !!target && (target.tagName === "TEXTAREA" || target.tagName === "INPUT" || target.tagName === "SELECT" || target.isContentEditable);

      if (modifier && event.key.toLowerCase() === "s") {
        event.preventDefault();
        try {
          const updated = workspaceProjects.map((project) => project.id === activeProjectId ? { ...project, name: projectName, files, activeFile, updatedAt: Date.now() } : project);
          const projects = updated.some((project) => project.id === activeProjectId) ? updated : [{ id: activeProjectId, name: projectName, files, activeFile, updatedAt: Date.now() }, ...updated];
          setWorkspaceProjects(projects);
          localStorage.setItem("forgeui.projects.v1", JSON.stringify({ projects, activeProjectId }));
          localStorage.setItem("forgeui.workspace.v1", JSON.stringify({ files, projectName }));
          setSaveState("SAVED LOCALLY");
          setNotice("Project saved locally.");
        } catch {
          setSaveState("SAVE FAILED");
          setNotice("Could not save this project in browser storage.");
        }
        return;
      }

      if (modifier && event.shiftKey && event.key.toLowerCase() === "f" && (!target || (target.tagName !== "INPUT" && target.tagName !== "SELECT"))) {
        event.preventDefault();
        if (!currentFile.name.endsWith(".json")) {
          setNotice("Format JSON is only available for JSON files.");
          return;
        }
        try {
          updateCurrentFile(JSON.stringify(JSON.parse(currentFile.content), null, 2));
          setNotice("Formatted " + currentFile.name);
        } catch {
          setNotice("Cannot format: fix the JSON syntax first.");
        }
        return;
      }

      if (modifier && event.key.toLowerCase() === "z" && !editingText) {
        event.preventDefault();
        if (event.shiftKey) redoEdit();
        else undoEdit();
        return;
      }
      if (modifier && event.key.toLowerCase() === "y" && !editingText) {
        event.preventDefault();
        redoEdit();
        return;
      }

      if (modifier && event.key.toLowerCase() === "d" && !editingText) {
        event.preventDefault();
        removeOrDuplicateSelected("duplicate");
        return;
      }

      if (editingText || modifier || event.altKey) return;
      if (event.key === "Escape") {
        setSelectedElementPath("root_panel");
        setNotice("Selection cleared to root panel.");
      } else if ((event.key === "Delete" || event.key === "Backspace") && selectedTreeElement?.path !== "root_panel") {
        event.preventDefault();
        removeOrDuplicateSelected("delete");
      }
    };

    window.addEventListener("keydown", handleWorkspaceKeys);
    return () => window.removeEventListener("keydown", handleWorkspaceKeys);
  }, [files, projectName, currentFile, selectedTreeElement, undoStack, redoStack]);

  return (
    <div className={"forge-app" + (preferences.theme === "light" ? " theme-light" : "")}>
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
          <div className="topbar-brand"><span className="mini-anvil"><Anvil /></span><strong>ForgeUi</strong><span className="topbar-slash">/</span><button className="topbar-project-switch" onClick={() => setShowWorkspaceManager(true)}>{projectName} <span>⌄</span></button></div>
          <div className="topbar-actions">
            <span className="save-state"><i /> {saveState}</span>
            <button className="topbar-button" onClick={() => setShowPreferences(true)}>⚙ Preferences</button><button className="topbar-button" onClick={openProjectSettings}>Project settings</button><button className="topbar-button" onClick={() => setShowPreview((value) => !value)}>{showPreview ? "Hide preview" : "Show preview"}</button>
            <button className="topbar-button" onClick={() => { try { const updated = workspaceProjects.map((project) => project.id === activeProjectId ? { ...project, name: projectName, files, activeFile, updatedAt: Date.now() } : project); const next = updated.some((project) => project.id === activeProjectId) ? updated : [{ id: activeProjectId, name: projectName, files, activeFile, updatedAt: Date.now() }, ...updated]; setWorkspaceProjects(next); localStorage.setItem("forgeui.projects.v1", JSON.stringify({ projects: next, activeProjectId })); localStorage.setItem("forgeui.workspace.v1", JSON.stringify({ files, projectName })); setSaveState("SAVED LOCALLY"); setNotice("Project saved locally."); } catch { setSaveState("SAVE FAILED"); } }}>Save</button>
            <button className="topbar-button" onClick={() => importInputRef.current?.click()}>Import ZIP</button>
            <button className="topbar-button" onClick={downloadProject}>Source ZIP</button><button className="export-button" onClick={() => setShowExportCenter(true)}><Icon>↓</Icon> Export Center</button>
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
              <div className="toolbar-right"><span className="notice-text">{notice}</span><button className="template-open-button" onClick={() => setShowTemplates(true)}><span>▦</span> Templates</button><button className="component-open-button" onClick={() => setShowComponentLibrary(true)}><span>＋</span> Components</button><button className="icon-button" onClick={addFile} title="Add file">＋</button></div>
            </div>

            <nav className="mobile-workspace-tabs" aria-label="Workspace panels">
              <button className={mobilePanel === "explorer" ? "active" : ""} onClick={() => setMobilePanel("explorer")}><span>01</span> Explorer</button>
              <button className={mobilePanel === "code" ? "active" : ""} onClick={() => setMobilePanel("code")}><span>02</span> Code</button>
              <button className={mobilePanel === "preview" ? "active" : ""} onClick={() => { setMobilePanel("preview"); setShowPreview(true); }}><span>03</span> Preview</button>
              <button className={mobilePanel === "inspector" ? "active" : ""} onClick={() => { setMobilePanel("inspector"); setShowInspector(true); }}><span>04</span> Inspect</button>
            </nav>
            <div className={(showPreview ? "editor-layout" : "editor-layout preview-hidden") + (previewFocus ? " preview-focus" : "")}>
              <aside className={"file-panel mobile-panel" + (mobilePanel === "explorer" ? " mobile-active" : "")}>
                <div className="panel-heading"><span>EXPLORER</span><div className="explorer-heading-actions"><button onClick={() => setShowAssets(true)} title="Open texture asset manager">▧</button><button onClick={() => importInputRef.current?.click()} title="Import source ZIP">↑</button><button onClick={renameActiveFile} title="Rename or move active file">✎</button><button onClick={deleteActiveFile} title="Delete active file">−</button><button onClick={addFile} title="New file or nested path">＋</button></div><input ref={importInputRef} className="hidden-file-input" type="file" accept=".zip,application/zip" onChange={inspectProjectArchive} /></div></div>
                <div className="explorer-search"><span>⌕</span><input value={treeFilter} onChange={(event) => setTreeFilter(event.target.value)} placeholder="Filter files..." aria-label="Filter project files" /></div><div className="project-tree"><div className="tree-root"><Icon>⌄</Icon><span>{projectName || "Untitled project"}</span></div>
                  {[...new Set(files.map((file) => file.path.split("/").slice(0, -1).join("/")).filter(Boolean))].sort().map((folder) => <div key={folder} className="tree-folder"><Icon>⌄</Icon><span>{folder}</span></div>)}
                  {visibleFiles.map((file) => <button key={file.path} className={activeFile === file.path ? "tree-file active" : "tree-file"} onClick={() => openProjectFile(file.path)} title={file.path}><Icon>{file.name.endsWith(".json") ? "{}" : "·"}</Icon><span className="tree-file-name">{file.path}</span></button>)}
                </div>
                <div className="element-tree">
                  <div className="element-tree-heading"><span>UI HIERARCHY</span><span>{uiTreeElements.length}</span></div>
                  {uiTreeElements.length ? uiTreeElements.map((element) => (
                    <button key={element.path} className={selectedElementPaths.includes(element.path) ? "element-tree-row selected" : "element-tree-row"} style={{ paddingLeft: 10 + element.depth * 12 }} onClick={() => {
                      selectElement(element.path, multiSelectMode);
                      setNotice("Selected " + element.name + " from UI hierarchy.");
                    }}>
                      <span className={"element-type-icon type-" + element.type}>{element.type === "panel" ? "▣" : element.type === "label" ? "T" : element.type === "image" ? "▧" : element.type === "button" ? "▱" : "◇"}</span>
                      <span className="element-tree-name">{element.name}</span>
                      <span className="element-tree-type">{element.type}</span>
                    </button>
                  )) : <div className="element-tree-empty">No UI controls detected in this file.</div>}
                </div>
                <div className="explorer-foot"><span className="tiny-status" /> {files.length} files in project</div>
              </aside>

              <section className={"code-panel mobile-panel" + (mobilePanel === "code" ? " mobile-active" : "")}>
                <div className="tab-strip"><div className="file-tab"><span className="json-mark">{isJson ? "{}" : "·"}</span>{currentFile.name}<span className="tab-close">×</span></div><span className="tab-path">{currentFile.path}</span></div>
                <div className="editor-toolbar"><span>{currentFile.kind}</span><div><span className={!validation.ok ? "validation invalid" : validation.warnings.length ? "validation warning" : "validation valid"}><i />{validation.label}</span><button className="history-action" disabled={!undoStack.length} onClick={undoEdit} title="Undo last edit (Ctrl/⌘ + Z)" aria-label={"Undo last edit, " + undoStack.length + " available"}><span>↶</span> Undo <small>{undoStack.length}</small></button><button className="history-action" disabled={!redoStack.length} onClick={redoEdit} title="Redo last edit (Ctrl/⌘ + Y)" aria-label={"Redo last edit, " + redoStack.length + " available"}><span>↷</span> Redo <small>{redoStack.length}</small></button><button onClick={() => setShowValidationDetails((value) => !value)}>{showValidationDetails ? "Hide report" : "View report"}</button><button onClick={() => setNotice(validation.warnings.length ? validation.warnings.join(" • ") : validation.ok ? (isUiDocument ? "JSON syntax and UI structure checks passed." : "JSON syntax check passed. No root_panel UI screen was detected.") : validation.detail)}>{isUiDocument ? "Validate UI" : "Validate JSON"}</button><button title="Ctrl/⌘ + Shift + F" onClick={() => { try { updateCurrentFile(JSON.stringify(JSON.parse(currentFile.content), null, 2)); setNotice("Formatted " + currentFile.name); } catch { setNotice("Cannot format: fix the JSON syntax first."); } }}>Format JSON</button><span className="shortcut-hint">Ctrl/⌘ S to save</span></div></div>
                {showValidationDetails && <div className="validation-report">
                  <div className="validation-report-head"><strong>Validation report</strong><span>{validation.warnings.length} finding(s)</span><button onClick={() => setShowValidationDetails(false)}>×</button></div>
                  {!validation.ok && !validation.warnings.length && <p className="validation-report-item error">{validation.detail}</p>}
                  {validation.warnings.length === 0 && validation.ok && <p className="validation-report-clean">No issues found. {isUiDocument ? "Basic UI structure checks passed." : "JSON syntax is valid."}</p>}
                  {validation.warnings.map((item, index) => <div className={"validation-report-item " + (item.startsWith("ERROR:") ? "error" : item.startsWith("REVIEW:") ? "review" : "warning")} key={item + index}><span>{item.startsWith("ERROR:") ? "ERROR" : item.startsWith("REVIEW:") ? "REVIEW" : "WARNING"}</span><p>{item.replace(/^(ERROR|REVIEW|WARNING):\s*/, "")}</p></div>)}
                  <p className="validation-report-note">Checks cover common UI structures, not the complete official Bedrock schema. Review compatibility in Minecraft before release.</p>
                </div>}
                <div className="code-editor">
                  {preferences.showLineNumbers && <div className="line-numbers" aria-hidden="true">{Array.from({ length: lineCount }, (_, index) => <span key={index}>{index + 1}</span>)}</div>}
                  <textarea className={preferences.wordWrap ? "editor-wrap" : ""} spellCheck={false} aria-label={"Code editor for " + currentFile.name} value={currentFile.content} onChange={(event) => updateCurrentFile(event.target.value)} />
                </div>
                <div className="editor-statusbar"><span>{currentFile.name}</span><span>{lineCount} lines <b>·</b> UTF-8 <b>·</b> {isJson ? "JSON" : "TEXT"}</span></div>
              </section>

              {showPreview && <section className={"preview-panel mobile-panel" + (mobilePanel === "preview" ? " mobile-active" : "")}>
                <div className="panel-heading"><span>PREVIEW CANVAS</span><div className="preview-tools"><button className={previewFocus ? "preview-expand-button active" : "preview-expand-button"} onClick={() => setPreviewFocus((value) => !value)} title={previewFocus ? "Exit expanded preview" : "Expand preview"}>{previewFocus ? "↙ Exit focus" : "⛶ Expand"}</button><span className="viewport-chip">LOGICAL {previewResolution.width}×{previewResolution.height}</span><select className="viewport-select" aria-label="Preview aspect ratio" value={viewportPreset} onChange={(event) => setViewportPreset(event.target.value)}><option value="16:9">16:9 · 1920×1080</option><option value="16:10">16:10 · 1920×1200</option><option value="4:3">4:3 · 1600×1200</option><option value="21:9">21:9 · 2560×1080</option></select><button onClick={() => setZoom((value) => Math.max(25, value - 5))}>−</button><span>{zoom}%</span><span className="preview-fit-readout" title="Automatic fit scale">FIT {Math.round(previewScale * 100)}%</span><button onClick={() => setZoom((value) => Math.min(250, value + 5))}>＋</button><button className="zoom-reset" onClick={() => setZoom(100)} title="Reset zoom">100%</button><button className={snapToGrid ? "snap-toggle active" : "snap-toggle"} onClick={() => setPreferences((p) => ({ ...p, snapToGrid: !p.snapToGrid }))} title="Snap movement to an 8px grid">Snap 8</button></div></div>
                <div className="preview-subtitle"><span className="engine-dot" /> LIVE JSON LAYOUT <span className="sim-tag">ELEMENT PREVIEW</span></div>
                <div className="device-stage plain-preview-stage">
                  <div ref={previewCanvasRef} className={"plain-preview-canvas" + (preferences.showCanvasGrid ? "" : " no-canvas-grid")} style={{ aspectRatio: viewportPreset.replace(":", " / ") }}>
                    <div className="plain-preview-logical" style={{ width: previewResolution.width, height: previewResolution.height, transform: "scale(" + (previewScale * zoom / 100) + ")" }}>
                    {(() => {
                      const rootNode = getNodeAtPath(currentFile.content, "root_panel");
                      return rootNode
                        ? renderPreviewNode(rootNode, "root_panel", selectedTreeElement?.path ?? "", selectedElementPaths, multiSelectMode, (path, additive) => {
                            selectElement(path, additive || multiSelectMode);
                            const item = uiTreeElements.find((element) => element.path === path);
                            if (item) setNotice("Selected " + item.name + " in preview.");
                          }, (path, deltaX, deltaY) => moveElementBy(path, deltaX, deltaY), (path, deltaX, deltaY) => resizeElementBy(path, deltaX, deltaY), true, textureAssets)
                        : <div className="plain-preview-empty">No root_panel found in this UI file.</div>;
                    })()}
                    </div>
                  </div>
                </div>
                <div className="preview-legend"><i /> Plain layout canvas <span>·</span> Select elements directly to edit properties</div>
              </section>}
              {showInspector && <aside className={"inspector-panel mobile-panel" + (mobilePanel === "inspector" ? " mobile-active" : "")}>
                <div className="inspector-title"><span>INSPECTOR</span><button className="inspector-add" onClick={() => addElementToJson("label")} title="Quick add label">＋ Label</button></div>
                <div className="inspector-content">
                  <div className="selection-mode-row">
                    <button className={multiSelectMode ? "selection-mode active" : "selection-mode"} onClick={() => setMultiSelectMode((value) => !value)}>
                      {multiSelectMode ? "✓ Multi-select on" : "＋ Multi-select"}
                    </button>
                  </div>
                  {selectedElementPaths.length > 1 && <>
                    <div className="multi-selection-bar"><strong>{selectedElementPaths.length} ELEMENTS SELECTED</strong><span>{multiSelectionParent ? "Same parent" : "Different parents"}</span></div>
                    <div className="multi-align-row">
                      <button disabled={!multiSelectionParent} onClick={() => alignSelection("x")}>Align X</button>
                      <button disabled={!multiSelectionParent} onClick={() => alignSelection("y")}>Align Y</button>
                      <button onClick={() => { setSelectedElementPaths([selectedElementPath]); setNotice("Multi-selection cleared."); }}>Clear</button>
                    </div>
                    <p className="multi-selection-hint">Use Multi-select mode or Shift + click. Alignment matches anchor offsets.</p>
                  </>}
                  <div className="inspector-section-heading">ELEMENT SYSTEM</div>
                  <div className="element-create-grid">
                    {(["panel", "label", "image", "button"] as const).map((type) => <button key={type} onClick={() => addElementToJson(type)}>＋ {type}</button>)}
                  </div>
                  <label>Selected element</label>
                  <div className="selected-element-name">{selectedTreeElement?.name ?? "No element selected"} <span>{selectedTreeElement?.type ?? "none"}</span></div>
                  {selectedTreeElement && <>
                    <div className="element-action-row">
                      <button onClick={() => removeOrDuplicateSelected("duplicate")}>Duplicate</button>
                      <button className="danger-action" onClick={() => removeOrDuplicateSelected("delete")}>Delete</button>
                    </div>
                    <div className="layer-order-row">
                      <span>LAYER ORDER</span>
                      <div>
                        <button onClick={() => reorderSelectedLayer(1)} title="Bring forward">↑ Forward</button>
                        <button onClick={() => reorderSelectedLayer(-1)} title="Send backward">↓ Backward</button>
                      </div>
                    </div>
                    <div className="component-name-editor"><span>COMPONENT NAME</span><strong>{selectedTreeElement.name}</strong><button onClick={renameSelectedElement}>Rename</button></div>
                    <div className="inspector-section-heading">STYLE PRESETS <span>QUICK APPLY</span></div>
                    <div className="style-preset-grid">
                      {(selectedTreeElement.type === "label" ? [
                        { name: "Heading", swatch: "#FFFFFF", properties: { color: "#FFFFFF", font_size: 22, font_type: "bold", line_height: 1.2, text_alignment: "left" } },
                        { name: "Body", swatch: "#D8DADD", properties: { color: "#D8DADD", font_size: 15, font_type: "normal", line_height: 1.4, text_alignment: "left" } },
                        { name: "Muted", swatch: "#9299A1", properties: { color: "#9299A1", font_size: 12, font_type: "normal", line_height: 1.3, text_alignment: "left" } },
                        { name: "Accent", swatch: "#F16436", properties: { color: "#F16436", font_size: 15, font_type: "bold", line_height: 1.3, text_alignment: "left" } }
                      ] : selectedTreeElement.type === "panel" ? [
                        { name: "Surface", swatch: "#292D32", properties: { background_color: "#292D32", alpha: 1, border_radius: 8 } },
                        { name: "Floating", swatch: "#383D44", properties: { background_color: "#383D44", alpha: 0.96, border_radius: 14 } },
                        { name: "Deep", swatch: "#17191C", properties: { background_color: "#17191C", alpha: 1, border_radius: 4 } },
                        { name: "Ember", swatch: "#482B21", properties: { background_color: "#482B21", alpha: 1, border_radius: 8 } }
                      ] : selectedTreeElement.type === "button" ? [
                        { name: "Primary", swatch: "#F16436", properties: { background_color: "#F16436", border_radius: 7 }, label: { color: "#FFFFFF", font_size: 13, font_type: "bold", text_alignment: "center" } },
                        { name: "Secondary", swatch: "#3B4148", properties: { background_color: "#3B4148", border_radius: 7 }, label: { color: "#F1F2F3", font_size: 13, font_type: "bold", text_alignment: "center" } },
                        { name: "Quiet", swatch: "#25292E", properties: { background_color: "#25292E", border_radius: 5 }, label: { color: "#C7CDD3", font_size: 12, font_type: "normal", text_alignment: "center" } },
                        { name: "Warning", swatch: "#8F3E32", properties: { background_color: "#8F3E32", border_radius: 7 }, label: { color: "#FFFFFF", font_size: 13, font_type: "bold", text_alignment: "center" } }
                      ] : []).map((preset) => <button key={preset.name} className="style-preset-button" onClick={() => applyStylePreset(preset)}><i style={{ background: preset.swatch }} /><span>{preset.name}</span><small>APPLY</small></button>)}
                    </div>
                    <div className="inspector-section-heading">PROPERTIES</div>
                    <div className="position-nudge">
                      <div><strong>PRECISE POSITION</strong><span>Move by UI units</span></div>
                      <div className="nudge-step-row">
                        {[1, 5, 10].map((step) => <button key={step} onClick={() => nudgeSelectedElement(step, 0)}>X +{step}</button>)}
                        {[1, 5, 10].map((step) => <button key={"y"+step} onClick={() => nudgeSelectedElement(0, step)}>Y +{step}</button>)}
                      </div>
                      <div className="nudge-step-row">
                        {[1, 5, 10].map((step) => <button key={"nx"+step} onClick={() => nudgeSelectedElement(-step, 0)}>X −{step}</button>)}
                        {[1, 5, 10].map((step) => <button key={"ny"+step} onClick={() => nudgeSelectedElement(0, -step)}>Y −{step}</button>)}
                      </div>
                    </div>
                    <label>Element anchor</label><select className="selected-element" value={typeof selectedNode?.anchor_from === "string" ? selectedNode.anchor_from : "top_left"} onChange={(event) => updateSelectedProperty("anchor_from", event.target.value)}>{["top_left","top_middle","top_right","left_middle","center","right_middle","bottom_left","bottom_middle","bottom_right"].map((anchor) => <option key={anchor} value={anchor}>{anchor.replaceAll("_", " ")}</option>)}</select>
                    <label>Parent anchor</label><select className="selected-element" value={typeof selectedNode?.anchor_to === "string" ? selectedNode.anchor_to : "top_left"} onChange={(event) => updateSelectedProperty("anchor_to", event.target.value)}>{["top_left","top_middle","top_right","left_middle","center","right_middle","bottom_left","bottom_middle","bottom_right"].map((anchor) => <option key={anchor} value={anchor}>{anchor.replaceAll("_", " ")}</option>)}</select>
                    <label>Offset X</label><input type="number" value={Array.isArray(selectedNode?.offset) ? Number.parseFloat(String(selectedNode.offset[0] ?? 0)) || 0 : 0} onChange={(event) => updateSelectedProperty("offset", [Number(event.target.value), ...(Array.isArray(selectedNode?.offset) ? [selectedNode.offset[1] ?? 0] : [0])])} />
                    <label>Offset Y</label><input type="number" value={Array.isArray(selectedNode?.offset) ? Number.parseFloat(String(selectedNode.offset[1] ?? 0)) || 0 : 0} onChange={(event) => updateSelectedProperty("offset", [Array.isArray(selectedNode?.offset) ? selectedNode.offset[0] ?? 0 : 0, Number(event.target.value)])} />
                    {selectedTreeElement.type === "label" && <>
                      <label>Text content</label><input value={typeof selectedNode?.text === "string" ? selectedNode.text : ""} onChange={(event) => updateSelectedProperty("text", event.target.value)} />
                      <label>Text color</label><div className="color-control"><input type="color" value={typeof selectedNode?.color === "string" && /^#[0-9a-fA-F]{6}$/.test(selectedNode.color) ? selectedNode.color : "#FFFFFF"} onChange={(event) => updateSelectedProperty("color", event.target.value)} /><span>{typeof selectedNode?.color === "string" ? selectedNode.color.toUpperCase() : "#FFFFFF"}</span></div><label>Text background</label><div className="color-control"><input type="color" value={typeof selectedNode?.background_color === "string" && /^#[0-9a-fA-F]{6}$/.test(selectedNode.background_color) ? selectedNode.background_color : "#292C30"} onChange={(event) => updateSelectedProperty("background_color", event.target.value)} /><span>{typeof selectedNode?.background_color === "string" ? selectedNode.background_color.toUpperCase() : "TRANSPARENT"}</span></div>
                      <label>Font size (px)</label><input type="number" min="1" max="160" value={Number(selectedNode?.font_size ?? 16)} onChange={(event) => updateSelectedProperty("font_size", Number(event.target.value))} />
                      <label>Label width</label><input value={Array.isArray(selectedNode?.size) ? String(selectedNode.size[0] ?? "") : ""} placeholder="e.g. 240 or 100%" onChange={(event) => updateSelectedProperty("size", [event.target.value, ...(Array.isArray(selectedNode?.size) ? [selectedNode.size[1] ?? "100%"] : ["100%"])])} />
                      <label>Label height</label><input value={Array.isArray(selectedNode?.size) ? String(selectedNode.size[1] ?? "") : ""} placeholder="e.g. 40 or 100%" onChange={(event) => updateSelectedProperty("size", [Array.isArray(selectedNode?.size) ? selectedNode.size[0] : "100%", event.target.value])} />
                      <label>Text alignment</label><select value={typeof selectedNode?.text_alignment === "string" ? selectedNode.text_alignment : "left"} onChange={(event) => updateSelectedProperty("text_alignment", event.target.value)}><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></select>
                      <label>Font weight</label><select value={typeof selectedNode?.font_type === "string" ? selectedNode.font_type : "normal"} onChange={(event) => updateSelectedProperty("font_type", event.target.value)}><option value="normal">Normal</option><option value="bold">Bold</option></select>
                      <label>Line height</label><input type="number" min="0.8" max="3" step="0.1" value={Number(selectedNode?.line_height ?? 1.3)} onChange={(event) => updateSelectedProperty("line_height", Number(event.target.value))} />
                    </>}
                    {selectedTreeElement.type === "panel" && <><label>Panel background</label><div className="color-control"><input type="color" value={typeof selectedNode?.background_color === "string" && /^#[0-9a-fA-F]{6}$/.test(selectedNode.background_color) ? selectedNode.background_color : "#292C30"} onChange={(event) => updateSelectedProperty("background_color", event.target.value)} /><span>{typeof selectedNode?.background_color === "string" ? selectedNode.background_color.toUpperCase() : "DEFAULT"}</span></div><label>Panel opacity</label><input type="number" min="0" max="1" step="0.05" value={Number(selectedNode?.alpha ?? 1)} onChange={(event) => updateSelectedProperty("alpha", Number(event.target.value))} /><label>Corner radius (px)</label><input type="number" min="0" max="120" value={Number(selectedNode?.border_radius ?? 0)} onChange={(event) => updateSelectedProperty("border_radius", Number(event.target.value))} /><label>Width</label><input value={Array.isArray(selectedNode?.size) ? String(selectedNode.size[0] ?? "") : ""} onChange={(event) => updateSelectedProperty("size", [event.target.value, ...(Array.isArray(selectedNode?.size) ? selectedNode.size.slice(1) : ["100%"])])} /><label>Height</label><input value={Array.isArray(selectedNode?.size) ? String(selectedNode.size[1] ?? "") : ""} onChange={(event) => updateSelectedProperty("size", [Array.isArray(selectedNode?.size) ? selectedNode.size[0] : "100%", event.target.value])} /></>}
                    {selectedTreeElement.type === "image" && <><label>Texture reference</label><input value={typeof selectedNode?.texture === "string" ? selectedNode.texture : ""} onChange={(event) => updateSelectedProperty("texture", event.target.value)} /><button className="asset-choose-button" onClick={() => setShowAssets(true)}>Browse imported textures <span>{Object.keys(textureAssets).length}</span></button><label>Image size (width, height)</label><input value={Array.isArray(selectedNode?.size) ? selectedNode.size.join(", ") : ""} onChange={(event) => updateSelectedProperty("size", event.target.value.split(",").map((part) => part.trim()))} /><label>Image opacity</label><input type="number" min="0" max="1" step="0.05" value={Number(selectedNode?.alpha ?? 1)} onChange={(event) => updateSelectedProperty("alpha", Number(event.target.value))} /></>}
                    {selectedTreeElement.type === "button" && <><label>Button label</label><input value={selectedNode && typeof selectedNode === "object" ? getNestedLabelText(selectedNode as Record<string, unknown>) : ""} onChange={(event) => updateSelectedButtonLabel(event.target.value)} /><label>Label color</label><div className="color-control"><input type="color" value={typeof selectedNode === "object" && selectedNode ? (() => { const label = getFirstNestedLabel(selectedNode as Record<string, unknown>); return typeof label?.color === "string" && /^#[0-9a-fA-F]{6}$/.test(label.color) ? label.color : "#FFFFFF"; })() : "#FFFFFF"} onChange={(event) => updateSelectedButtonLabelProperty("color", event.target.value)} /><span>TEXT COLOR</span></div><label>Label font size (px)</label><input type="number" min="1" max="120" value={typeof selectedNode === "object" && selectedNode ? Number(getFirstNestedLabel(selectedNode as Record<string, unknown>)?.font_size ?? 16) : 16} onChange={(event) => updateSelectedButtonLabelProperty("font_size", Number(event.target.value))} /><label>Label alignment</label><select value={typeof selectedNode === "object" && selectedNode ? String(getFirstNestedLabel(selectedNode as Record<string, unknown>)?.text_alignment ?? "center") : "center"} onChange={(event) => updateSelectedButtonLabelProperty("text_alignment", event.target.value)}><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></select><label>Button background</label><div className="color-control"><input type="color" value={typeof selectedNode?.background_color === "string" && /^#[0-9a-fA-F]{6}$/.test(selectedNode.background_color) ? selectedNode.background_color : "#F16436"} onChange={(event) => updateSelectedProperty("background_color", event.target.value)} /><span>{typeof selectedNode?.background_color === "string" ? selectedNode.background_color.toUpperCase() : "#F16436"}</span></div><label>Button corner radius (px)</label><input type="number" min="0" max="120" value={Number(selectedNode?.border_radius ?? 8)} onChange={(event) => updateSelectedProperty("border_radius", Number(event.target.value))} /><label>Button size</label><input value={Array.isArray(selectedNode?.size) ? selectedNode.size.join(", ") : ""} onChange={(event) => updateSelectedProperty("size", event.target.value.split(",").map((part) => part.trim()))} /></>}
                    <div className="inspector-section-heading">ELEMENT INFO</div>
                    <div className="inspector-meta"><span>Type</span><strong>{selectedTreeElement.type}</strong><span>Element ID</span><strong>{selectedTreeElement.name}</strong><span>Source</span><strong>{currentFile.name}</strong></div>
                  </>}
                  <div className="inspector-note">Edits update the JSON source immediately. Starter properties are scaffolding, not a complete Bedrock schema validator.</div>
                </div>
              </aside>}
            </div>

            {showAssets && <div className="template-overlay asset-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowAssets(false); }}>
              <section className="template-dialog asset-dialog" role="dialog" aria-modal="true" aria-labelledby="asset-dialog-title">
                <div className="template-dialog-head">
                  <div><span className="template-kicker">PROJECT LIBRARY</span><h2 id="asset-dialog-title">Texture assets</h2><p>Browse imported images and assign one to the selected image element.</p></div>
                  <button className="template-close" onClick={() => setShowAssets(false)} aria-label="Close texture manager">×</button>
                </div>
                <div className="asset-toolbar">
                  <input value={assetFilter} onChange={(event) => setAssetFilter(event.target.value)} placeholder="Search texture paths..." aria-label="Search texture assets" />
                  <button onClick={() => { setSelectedAssetPath(""); textureFileInputRef.current?.click(); }}>＋ Add image</button>
                  <button onClick={() => importInputRef.current?.click()}>Import ZIP</button>
                  <span>{Object.keys(textureAssets).length} assets</span>
                  <input ref={textureFileInputRef} className="hidden-file-input" type="file" accept="image/png,image/jpeg,image/webp" onChange={importTextureFile} />
                </div>
                <div className="texture-analyzer">
                  <div className="texture-analyzer-stats">
                    <button className={assetFilterMode === "all" ? "active" : ""} onClick={() => setAssetFilterMode("all")}><strong>{Object.keys(textureAssets).length}</strong><span>All assets</span></button>
                    <button className={assetFilterMode === "used" ? "active" : ""} onClick={() => setAssetFilterMode("used")}><strong>{Object.keys(textureAssets).filter((path) => (textureUsage.assetUsage[path] ?? 0) > 0).length}</strong><span>Used</span></button>
                    <button className={assetFilterMode === "unused" ? "active" : ""} onClick={() => setAssetFilterMode("unused")}><strong>{textureUsage.unused.length}</strong><span>Unused</span></button>
                    <div className={textureUsage.broken.length ? "texture-broken-count has-issues" : "texture-broken-count"}><strong>{textureUsage.broken.length}</strong><span>Broken refs</span></div>
                  </div>
                  {textureUsage.unused.length > 0 && <button className="texture-clean-button" onClick={() => {
                    if (!window.confirm("Remove " + textureUsage.unused.length + " unused texture asset(s)? This does not change your JSON files.")) return;
                    setTextureAssets((previous) => { const next = { ...previous }; textureUsage.unused.forEach((path) => { delete next[path]; }); return next; });
                    if (textureUsage.unused.includes(selectedAssetPath)) setSelectedAssetPath("");
                    setNotice("Removed " + textureUsage.unused.length + " unused texture asset(s).");
                  }}>Clean unused assets ({textureUsage.unused.length})</button>}
                  {textureUsage.broken.length > 0 && <div className="texture-broken-list"><strong>References missing from this asset library</strong>{textureUsage.broken.slice(0, 5).map((item, index) => <div key={item.path + index}><code>{item.path}</code><small>{item.file} | {item.reason}</small></div>)}</div>}
                </div>
                <div className="asset-editor-layout">
                  <div className="asset-grid">
                    {filteredTextureEntries.map(([path, source]) => {
                      const basename = path.split("/").pop() || path;
                      const isAssigned = typeof selectedNode?.texture === "string" && (selectedNode.texture === path || selectedNode.texture.split("/").pop() === basename);
                      return <article className={selectedAssetPath === path ? "asset-card selected" : "asset-card"} key={path}>
                        <button className="asset-card-select" onClick={() => { setSelectedAssetPath(path); setAssetDimensions("Loading image dimensions…"); }} aria-label={"Inspect " + basename}>
                          <div className="asset-thumb"><img src={source} alt={basename} /></div>
                          <div className="asset-card-copy"><strong title={basename}>{basename}</strong><small title={path}>{path}</small></div>
                        </button>
                        <span className="asset-usage-count">{textureUsage.assetUsage[path] ?? 0} uses</span>
                        <button className="asset-assign" onClick={() => {
                          if (selectedTreeElement?.type !== "image") {
                            setNotice("Select an image element in the Inspector before assigning a texture.");
                            return;
                          }
                          updateSelectedProperty("texture", path);
                          setShowAssets(false);
                          setNotice("Assigned " + basename + " to " + selectedTreeElement.name + ".");
                        }} disabled={selectedTreeElement?.type !== "image"}>{isAssigned ? "Assigned" : "Use texture"}</button>
                        <button className="asset-remove" title={"Remove " + basename} onClick={() => {
                          setTextureAssets((previous) => { const next = { ...previous }; delete next[path]; return next; });
                          if (selectedAssetPath === path) setSelectedAssetPath("");
                          setNotice("Removed texture asset " + basename + ".");
                        }}>×</button>
                      </article>;
                    })}
                    {!Object.keys(textureAssets).length && <div className="asset-empty"><span>▧</span><strong>No texture assets yet</strong><p>Add an image directly or import a project ZIP containing PNG, JPG, or WebP images.</p></div>}
                    {!!Object.keys(textureAssets).length && !filteredTextureEntries.length && <div className="asset-empty"><strong>No assets in this filter</strong><p>Change the usage filter or search for another texture path.</p></div>}
                  </div>
                  <aside className="asset-detail">
                    {selectedAssetPath && textureAssets[selectedAssetPath] ? <>
                      <div className="asset-detail-preview"><img src={textureAssets[selectedAssetPath]} alt={selectedAssetPath.split("/").pop() || "Selected texture"} onLoad={(event) => setAssetDimensions(event.currentTarget.naturalWidth + " × " + event.currentTarget.naturalHeight + " px")} /></div>
                      <span className="asset-detail-kicker">SELECTED TEXTURE</span>
                      <strong title={selectedAssetPath}>{selectedAssetPath.split("/").pop()}</strong>
                      <small title={selectedAssetPath}>{selectedAssetPath}</small>
                      <div className="asset-detail-meta"><span>Dimensions</span><b>{assetDimensions}</b><span>Format</span><b>{selectedAssetPath.split(".").pop()?.toUpperCase() || "IMAGE"}</b><span>Approx. data size</span><b>{Math.round(textureAssets[selectedAssetPath].length * 0.75 / 1024)} KB</b></div>
                      <button className="asset-detail-action" onClick={() => textureFileInputRef.current?.click()}>Replace image</button>
                    </> : <div className="asset-detail-empty"><span>▧</span><strong>Select a texture</strong><p>Choose an asset to inspect its preview, dimensions, and file details.</p></div>}
                  </aside>
                </div>
                <div className="template-dialog-foot"><span>SUPPORTED</span><p>PNG · JPG · WEBP. Assets are stored locally in this browser and included in Source ZIP and .mcpack exports.</p></div>
              </section>
            </div>}
            {showWorkspaceManager && <div className="template-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowWorkspaceManager(false); }}>
              <section className="template-dialog workspace-manager-dialog" role="dialog" aria-modal="true" aria-labelledby="workspace-manager-title">
                <div className="template-dialog-head"><div><span className="template-kicker">LOCAL PROJECT LIBRARY</span><h2 id="workspace-manager-title">Workspace Manager</h2><p>Switch between independent project files saved in this browser.</p></div><button className="template-close" onClick={() => setShowWorkspaceManager(false)} aria-label="Close workspace manager">×</button></div>
                <div className="workspace-manager-toolbar"><span>{workspaceProjects.length} PROJECT{workspaceProjects.length === 1 ? "" : "S"}</span><button className="export-button" onClick={createWorkspaceProject}>＋ New project</button></div>
                <div className="workspace-project-list">{workspaceProjects.map((project) => <article className={"workspace-project-card" + (project.id === activeProjectId ? " current" : "")} key={project.id}>
                  <div className="workspace-project-icon"><Anvil /></div>
                  <div className="workspace-project-info"><strong>{project.name}</strong><span>{project.files.length} files · Updated {new Date(project.updatedAt).toLocaleDateString()}</span><small>{project.files.some((file) => file.path === "manifest.json") ? "RESOURCE PACK" : "SOURCE PROJECT"}</small></div>
                  <div className="workspace-project-actions"><button onClick={() => switchWorkspaceProject(project)}>{project.id === activeProjectId ? "Current" : "Open"}</button><button title="Duplicate project" onClick={() => duplicateWorkspaceProject(project)}>⧉</button><button title="Rename project" onClick={() => renameWorkspaceProject(project)}>✎</button><button title="Delete project" onClick={() => deleteWorkspaceProject(project)}>×</button></div>
                </article>)}</div>
                <div className="workspace-manager-note">Project files and texture libraries are stored separately for each project in this browser. Export a Source ZIP for an independent backup.</div>
              </section>
            </div>}
            {showImportCenter && importReport && <div className="template-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowImportCenter(false); }}>
              <section className="template-dialog import-center-dialog" role="dialog" aria-modal="true" aria-labelledby="import-center-title">
                <div className="template-dialog-head"><div><span className="template-kicker">ARCHIVE INSPECTION</span><h2 id="import-center-title">Import Center</h2><p>Review the ZIP contents before merging them into your workspace.</p></div><button className="template-close" onClick={() => setShowImportCenter(false)} aria-label="Close import center">×</button></div>
                <div className="import-archive-name"><span>SELECTED ARCHIVE</span><strong>{importReport.name}</strong></div>
                <div className="export-center-summary"><div><strong>{importReport.files}</strong><span>TEXT FILES</span></div><div><strong>{importReport.textures}</strong><span>TEXTURES</span></div><div><strong>{importReport.conflicts}</strong><span>PATH CONFLICTS</span></div></div>
                <div className="export-check-list">
                  <div className="export-check-row"><span className={"export-check-status " + (importReport.hasManifest ? "status-pass" : "status-warn")}>{importReport.hasManifest ? "✓" : "!"}</span><div><strong>Resource pack manifest</strong><p>{importReport.hasManifest ? "Root manifest.json found in archive." : "No root manifest.json detected. This may be a source-only archive."}</p></div></div>
                  <div className="export-check-row"><span className="export-check-status status-pass">✓</span><div><strong>UI documents</strong><p>{importReport.uiFiles} JSON document(s) containing root_panel detected.</p></div></div>
                  <div className="export-check-row"><span className={"export-check-status " + (importReport.conflicts ? "status-warn" : "status-pass")}>{importReport.conflicts ? "!" : "✓"}</span><div><strong>Existing paths</strong><p>{importReport.conflicts ? importReport.conflicts + " path(s) already exist. Import will replace matching files." : "No file path conflicts with the current workspace."}</p></div></div>
                  <div className="export-check-row"><span className={"export-check-status " + (importReport.unsupported ? "status-warn" : "status-pass")}>{importReport.unsupported ? "!" : "✓"}</span><div><strong>Unsupported or unsafe entries</strong><p>{importReport.unsupported} archive entry/entries will be skipped.</p></div></div>
                </div>
                <div className="export-center-foot"><span>IMPORT LIMIT: 15 MB ZIP · 100 TEXT FILES · 40 TEXTURES</span><div><button className="topbar-button" onClick={() => { setShowImportCenter(false); setPendingArchive(null); }}>Cancel</button><button className="export-button" disabled={!pendingArchive || (!importReport.files && !importReport.textures)} onClick={() => { if (!pendingArchive) return; const file = pendingArchive; setShowImportCenter(false); setPendingArchive(null); void importProjectArchive({ target: { files: [file], value: "" } } as unknown as ChangeEvent<HTMLInputElement>); }}>Import into workspace</button></div></div>
              </section>
            </div>}
            {showExportCenter && <div className="template-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowExportCenter(false); }}>
              <section className="template-dialog export-center-dialog" role="dialog" aria-modal="true" aria-labelledby="export-center-title">
                <div className="template-dialog-head"><div><span className="template-kicker">BUILD & PACKAGE</span><h2 id="export-center-title">Export Center</h2><p>Review your pack structure before generating the Minecraft Bedrock package.</p></div><button className="template-close" onClick={() => setShowExportCenter(false)} aria-label="Close export center">×</button></div>
                <div className="export-center-summary"><div><strong>{files.length}</strong><span>PROJECT FILES</span></div><div><strong>{Object.keys(textureAssets).length}</strong><span>TEXTURE ASSETS</span></div><div><strong>{exportReport.filter((item) => item.status === "FAIL").length}</strong><span>BLOCKING ISSUES</span></div></div>
                <div className="export-check-list">{exportReport.map((item) => <div className="export-check-row" key={item.title}><span className={"export-check-status status-" + item.status.toLowerCase()}>{item.status === "PASS" ? "✓" : item.status === "WARN" ? "!" : "×"}</span><div><strong>{item.title}</strong><p>{item.detail}</p></div></div>)}</div>
                <div className="export-center-foot"><span>PACKAGING DOES NOT GUARANTEE IN-GAME UI COMPATIBILITY.</span><div><button className="topbar-button" onClick={() => setShowExportCenter(false)}>Close</button><button className="export-button" disabled={exportReport.some((item) => item.status === "FAIL")} onClick={() => { setShowExportCenter(false); void downloadMcpack(); }}><Icon>↓</Icon> Build .mcpack</button></div></div>
              </section>
            </div>}
            {showPreferences && <div className="template-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowPreferences(false); }}>
              <section className="template-dialog preferences-dialog" role="dialog" aria-modal="true" aria-labelledby="preferences-title">
                <div className="template-dialog-head"><div><span className="template-kicker">EDITOR CONFIGURATION</span><h2 id="preferences-title">Settings & Preferences</h2><p>Preferences are saved locally in this browser.</p></div><button className="template-close" onClick={() => setShowPreferences(false)} aria-label="Close preferences">×</button></div>
                <div className="preferences-content">
                  <section className="preferences-section"><div><strong>Appearance</strong><small>Choose the workspace color scheme.</small></div><div className="preferences-choice-row"><button className={preferences.theme === "dark" ? "active" : ""} onClick={() => setPreferences((p) => ({ ...p, theme: "dark" }))}>Dark</button><button className={preferences.theme === "light" ? "active" : ""} onClick={() => setPreferences((p) => ({ ...p, theme: "light" }))}>Light</button></div></section>
                  <section className="preferences-section"><div><strong>Canvas</strong><small>Default landscape artboard and preview helpers.</small></div><label>Default resolution<select value={preferences.defaultResolution} onChange={(event) => setPreferences((p) => ({ ...p, defaultResolution: event.target.value }))}><option value="16:9">16:9 · 1920 × 1080</option><option value="16:10">16:10 · 1920 × 1200</option><option value="4:3">4:3 · 1600 × 1200</option><option value="21:9">21:9 · 2560 × 1080</option></select></label><label className="preferences-toggle"><span>Show canvas grid</span><input type="checkbox" checked={preferences.showCanvasGrid} onChange={(event) => setPreferences((p) => ({ ...p, showCanvasGrid: event.target.checked }))} /></label><label className="preferences-toggle"><span>Snap movement to 8px grid</span><input type="checkbox" checked={preferences.snapToGrid} onChange={(event) => setPreferences((p) => ({ ...p, snapToGrid: event.target.checked }))} /></label></section>
                  <section className="preferences-section"><div><strong>Code editor</strong><small>Adjust the editing surface.</small></div><label className="preferences-toggle"><span>Show line numbers</span><input type="checkbox" checked={preferences.showLineNumbers} onChange={(event) => setPreferences((p) => ({ ...p, showLineNumbers: event.target.checked }))} /></label><label className="preferences-toggle"><span>Wrap long lines</span><input type="checkbox" checked={preferences.wordWrap} onChange={(event) => setPreferences((p) => ({ ...p, wordWrap: event.target.checked }))} /></label></section>
                  <section className="preferences-section"><div><strong>Autosave</strong><small>Delay before workspace changes are stored.</small></div><label>Save delay<select value={preferences.autosaveDelay} onChange={(event) => setPreferences((p) => ({ ...p, autosaveDelay: Number(event.target.value) }))}><option value={250}>250 ms · Fast</option><option value={450}>450 ms · Balanced</option><option value={800}>800 ms · Relaxed</option><option value={1200}>1.2 s · Minimal writes</option></select></label></section>
                  <div className="preferences-foot"><span>STORAGE</span><p>{workspaceProjects.length} local project(s) · {files.length} files in this project · {Object.keys(textureAssets).length} texture asset(s). Preferences do not delete project data.</p><button onClick={() => { setPreferences(DEFAULT_PREFERENCES); setNotice("Editor preferences reset to defaults."); }}>Reset preferences</button></div>
                </div>
                <div className="template-dialog-foot"><span>LOCAL SETTINGS</span><button className="export-button" onClick={() => setShowPreferences(false)}>Done</button></div>
              </section>
            </div>}
            {showProjectSettings && <div className="template-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowProjectSettings(false); }}>
              <section className="template-dialog project-settings-dialog" role="dialog" aria-modal="true" aria-labelledby="project-settings-title">
                <div className="template-dialog-head"><div><span className="template-kicker">PACK CONFIGURATION</span><h2 id="project-settings-title">Project settings</h2><p>Update resource-pack metadata written to the root manifest.json.</p></div><button className="template-close" onClick={() => setShowProjectSettings(false)} aria-label="Close project settings">×</button></div>
                <div className="project-settings-form">
                  <label>Project name<input value={projectName} onChange={(event) => setProjectName(event.target.value)} placeholder="My Bedrock UI Pack" /></label>
                  <label>Pack description<textarea value={packDescription} onChange={(event) => setPackDescription(event.target.value)} rows={3} placeholder="Describe your resource pack" /></label>
                  <div className="project-settings-row"><label>Pack version<input value={packVersion} onChange={(event) => setPackVersion(event.target.value)} placeholder="1.0.0" /></label><label>Minimum engine version<input value={minEngineVersion} onChange={(event) => setMinEngineVersion(event.target.value)} placeholder="1.21.0" /></label></div>
                  <div className="project-settings-row"><label>Header UUID<input value={headerUuid} onChange={(event) => setHeaderUuid(event.target.value)} spellCheck={false} /></label><label>Resource module UUID<input value={moduleUuid} onChange={(event) => setModuleUuid(event.target.value)} spellCheck={false} /></label></div><div className="project-settings-note"><strong>UUID format</strong><span>Use valid UUID values. UUIDs are stored in manifest.json and retained during export.</span></div>
                </div>
                <div className="template-dialog-foot project-settings-actions"><span>MANIFEST.JSON</span><button className="export-button" onClick={applyProjectSettings}>Apply settings</button></div>
              </section>
            </div>}
            {showComponentLibrary && <div className="template-overlay component-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowComponentLibrary(false); }}>
              <section className="template-dialog component-dialog" role="dialog" aria-modal="true" aria-labelledby="component-dialog-title">
                <div className="template-dialog-head"><div><span className="template-kicker">BEDROCK COMPONENT LIBRARY</span><h2 id="component-dialog-title">Add a UI component</h2><p>Insert a reusable layout block into the selected panel. You can edit every property afterward.</p></div><button className="template-close" onClick={() => setShowComponentLibrary(false)} aria-label="Close component library">×</button></div>
                <div className="component-library-toolbar"><span>READY-TO-EDIT BLOCKS</span><div>{["ALL","DISPLAY","INTERACTION","TYPOGRAPHY","LAYOUT","FEEDBACK"].map((filter) => <button key={filter} className={componentFilter === filter ? "active" : ""} onClick={() => setComponentFilter(filter)}>{filter}</button>)}</div></div>
                <div className="component-library-grid">{bedrockComponents.filter((component) => componentFilter === "ALL" || component.category === componentFilter).map((component) => <article className="component-library-card" key={component.id}><div className={"component-art component-art-" + component.id}><span /><i /><b /></div><div className="component-library-copy"><small>{component.category}</small><strong>{component.name}</strong><p>{component.description}</p><button onClick={() => insertLibraryComponent(component)}>＋ Insert component</button></div></article>)}</div>
                <div className="template-dialog-foot"><span>INSERT MODE</span><p>Components are starter JSON patterns, not guaranteed official Bedrock controls. Existing files remain intact.</p></div>
              </section>
            </div>}
            {showTemplates && <div className="template-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowTemplates(false); }}>
              <section className="template-dialog" role="dialog" aria-modal="true" aria-labelledby="template-dialog-title">
                <div className="template-dialog-head">
                  <div><span className="template-kicker">STARTER LIBRARY</span><h2 id="template-dialog-title">Choose a UI template</h2><p>Start with a layout scaffold, then customize its controls and Bedrock properties.</p></div>
                  <button className="template-close" onClick={() => setShowTemplates(false)} aria-label="Close templates">×</button>
                </div>
                <div className="template-grid">
                  {bedrockTemplates.map((template) => <button className="template-card" key={template.id} onClick={() => createFromTemplate(template)}>
                    <span className={"template-art template-art-" + template.id}><i /><b /><em /></span>
                    <span className="template-card-copy"><strong>{template.name}</strong><small>{template.description}</small><span className="template-card-action">Create file <b>↗</b></span></span>
                  </button>)}
                </div>
                <div className="template-dialog-foot"><span>NEW FILE</span><p>Templates create a separate JSON file. Existing project files are not overwritten.</p></div>
              </section>
            </div>}
            <div className="bottom-dock">
              <div className="dock-left"><span className={!validation.ok ? "dock-error" : validation.warnings.length ? "dock-warning" : "dock-check"}>{validation.ok ? "✓" : "!"}</span><strong>{validation.detail}</strong><span className="dock-divider" /><span>{files.length} project files</span></div>
              <div className="dock-right"><button onClick={() => setShowInspector((value) => !value)}>{showInspector ? "Hide inspector" : "Show inspector"}</button><span>CORE ENGINE PREVIEW</span></div>
            </div>

          </>
        )}
      </main>
    </div>
  );
}




function validateUiDocument(parsed: unknown, textureAssets: Record<string, string> = {}): string[] {
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return ["ERROR: Document root must be a JSON object."];
  const root = parsed as Record<string, unknown>;
  const issues: string[] = [];
  const anchors = new Set(["top_left","top_middle","top_right","left_middle","center","right_middle","bottom_left","bottom_middle","bottom_right"]);
  const allowed = new Set(["type","size","offset","anchor_from","anchor_to","controls","text","color","font_size","font_type","text_alignment","line_height","texture","alpha","background_color","layer","clip_direction","property_bag","enabled","visible","ignored","tiled","fill","uv","uv_size","nine_slice","max_size","min_size","locked_control","bindings","$focus_override","$pressed_button_name"]);
  if (typeof root.namespace !== "string" || !root.namespace.trim()) issues.push("WARNING: Missing or empty namespace.");
  const rootPanel = root.root_panel;
  if (!rootPanel || typeof rootPanel !== "object" || Array.isArray(rootPanel)) {
    issues.push("ERROR: Missing root_panel object.");
    return issues;
  }
  if ((rootPanel as Record<string, unknown>).type !== "panel") issues.push("ERROR: root_panel must have type 'panel'.");
  const basenameIndex = new Map<string, string[]>();
  Object.keys(textureAssets).forEach((path) => {
    const name = path.split("/").pop()?.toLowerCase() ?? path.toLowerCase();
    basenameIndex.set(name, [...(basenameIndex.get(name) ?? []), path]);
  });
  const visit = (value: unknown, path: string): void => {
    if (Array.isArray(value)) {
      value.forEach((child, index) => visit(child, path + "[" + index + "]"));
      return;
    }
    if (!value || typeof value !== "object") return;
    const record = value as Record<string, unknown>;
    if (typeof record.type === "string") {
      const type = record.type.toLowerCase();
      if (!["panel","label","image","button"].includes(type)) issues.push("WARNING: " + path + " uses '" + type + "', which the current preview does not render.");
      Object.keys(record).forEach((key) => {
        if (!allowed.has(key)) issues.push("REVIEW: " + path + "." + key + " is not in the common property reference. It may still be a valid custom Bedrock property.");
      });
      if (type === "label" && typeof record.text !== "string") issues.push("ERROR: " + path + " label needs a text string.");
      if (type === "image" && (typeof record.texture !== "string" || !record.texture.trim())) issues.push("ERROR: " + path + " image needs a texture reference.");
      if (typeof record.texture === "string" && record.texture.trim() && Object.keys(textureAssets).length) {
        const ref = record.texture.trim();
        if (!Object.prototype.hasOwnProperty.call(textureAssets, ref)) {
          const matches = basenameIndex.get(ref.split("/").pop()?.toLowerCase() ?? ref.toLowerCase()) ?? [];
          if (matches.length === 0) issues.push("WARNING: " + path + " texture '" + ref + "' is not present in the imported asset library.");
          else if (matches.length > 1) issues.push("REVIEW: " + path + " texture '" + ref + "' matches multiple imported files.");
        }
      }
      if (record.size !== undefined) {
        if (!Array.isArray(record.size) || record.size.length < 2) issues.push("ERROR: " + path + " size must contain width and height.");
        else record.size.slice(0, 2).forEach((dimension, index) => {
          if (typeof dimension === "number" && (!Number.isFinite(dimension) || dimension < 0)) issues.push("ERROR: " + path + " size[" + index + "] must be a non-negative number.");
          else if (typeof dimension !== "number" && (typeof dimension !== "string" || !dimension.trim())) issues.push("ERROR: " + path + " size[" + index + "] must be a number or non-empty string.");
        });
      }
      if (record.offset !== undefined && (!Array.isArray(record.offset) || record.offset.length < 2 || record.offset.slice(0, 2).some((item) => typeof item !== "number" && typeof item !== "string"))) issues.push("ERROR: " + path + " offset must contain X and Y values.");
      for (const key of ["anchor_from","anchor_to"]) if (record[key] !== undefined && (typeof record[key] !== "string" || !anchors.has(record[key] as string))) issues.push("ERROR: " + path + " has an invalid " + key + " value.");
      if (record.alpha !== undefined && (typeof record.alpha !== "number" || !Number.isFinite(record.alpha) || record.alpha < 0 || record.alpha > 1)) issues.push("ERROR: " + path + " alpha must be between 0 and 1.");
      if (record.font_size !== undefined && !(typeof record.font_size === "number" && Number.isFinite(record.font_size) && record.font_size > 0) && !(typeof record.font_size === "string" && record.font_size.trim())) issues.push("ERROR: " + path + " font_size must be a positive number or non-empty string.");
      if (record.color !== undefined && typeof record.color === "string" && !/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(record.color) && !/^(white|black|red|green|blue|yellow|orange|gray|grey|transparent)$/i.test(record.color)) issues.push("REVIEW: " + path + " color format is not a recognized CSS color. Bedrock may use a different format.");
      if (record.controls !== undefined && (!Array.isArray(record.controls) && (typeof record.controls !== "object" || record.controls === null))) issues.push("ERROR: " + path + " controls must be an array or object.");
    }
    Object.entries(record).forEach(([key, child]) => visit(child, path ? path + "." + key : key));
  };
  visit(rootPanel, "root_panel");
  return [...new Set(issues)].slice(0, 60);
}

function getAnchoredElementStyle(node: Record<string, unknown> | null): Record<string, string> {
  if (!node) return {};

  const anchorPoints: Record<string, { x: number; y: number }> = {
    top_left: { x: 0, y: 0 },
    top_middle: { x: 50, y: 0 },
    top_right: { x: 100, y: 0 },
    left_middle: { x: 0, y: 50 },
    center: { x: 50, y: 50 },
    right_middle: { x: 100, y: 50 },
    bottom_left: { x: 0, y: 100 },
    bottom_middle: { x: 50, y: 100 },
    bottom_right: { x: 100, y: 100 },
  };

  const fromKey = typeof node.anchor_from === "string" ? node.anchor_from : "top_left";
  const toKey = typeof node.anchor_to === "string" ? node.anchor_to : "top_left";
  const from = anchorPoints[fromKey] ?? anchorPoints.top_left;
  const to = anchorPoints[toKey] ?? anchorPoints.top_left;
  const size = Array.isArray(node.size) ? node.size : [];
  const offset = Array.isArray(node.offset) ? node.offset : [];
  const style: Record<string, string> = {
    position: "absolute",
    left: `calc(${to.x}% + ${toCssLength(offset[0])})`,
    top: `calc(${to.y}% + ${toCssLength(offset[1])})`,
    right: "auto",
    bottom: "auto",
    transform: `translate(${-from.x}%, ${-from.y}%)`,
    boxSizing: "border-box",
    "--forge-anchor-x": from.x + "%",
    "--forge-anchor-y": from.y + "%",
  };

  const width = size[0];
  const height = size[1];
  if (typeof width === "string" || typeof width === "number") {
    style.width = typeof width === "number" ? width + "px" : width;
  }
  if (typeof height === "string" || typeof height === "number") {
    style.height = typeof height === "number" ? height + "px" : height;
  }
  if (typeof node.alpha === "number") {
    style.opacity = String(Math.max(0, Math.min(1, node.alpha)));
  }
  if (typeof node.font_size === "number" && Number.isFinite(node.font_size)) {
    style.fontSize = node.font_size + "px";
  } else if (typeof node.font_size === "string" && node.font_size.trim()) {
    const fontSize = node.font_size.trim();
    style.fontSize = /^\d+(\.\d+)?$/.test(fontSize) ? fontSize + "px" : fontSize;
  }
  if (typeof node.text_alignment === "string") {
    const alignment = node.text_alignment.toLowerCase();
    style.textAlign = alignment === "center" || alignment === "right" || alignment === "left" ? alignment : "left";
  }
  if (typeof node.font_type === "string") {
    style.fontWeight = node.font_type.toLowerCase().includes("bold") ? "700" : "400";
  }
  if (typeof node.line_height === "number" && Number.isFinite(node.line_height)) {
    style.lineHeight = String(node.line_height);
  }
  if (typeof node.background_color === "string") style.backgroundColor = node.background_color;
  if (typeof node.border_radius === "number" && Number.isFinite(node.border_radius)) style.borderRadius = Math.max(0, node.border_radius) + "px";
  return style;
}

function toCssLength(value: unknown): string {
  if (typeof value === "number" && Number.isFinite(value)) return value + "px";
  if (typeof value === "string" && value.trim()) {
    const trimmed = value.trim();
    return /^-?\\d+(\\.\\d+)?$/.test(trimmed) ? trimmed + "px" : trimmed;
  }
  return "0px";
}

function renderPreviewNode(
  node: Record<string, unknown>,
  path: string,
  selectedPath: string,
  selectedPaths: string[],
  multiSelectMode: boolean,
  onSelect: (path: string, additive: boolean) => void,
  onDrag: (path: string, deltaX: number, deltaY: number) => void,
  onResize: (path: string, deltaX: number, deltaY: number) => void,
  isRoot = false,
  textureAssets: Record<string, string> = {}
): ReactNode {
  const type = typeof node.type === "string" ? node.type.toLowerCase() : "unknown";
  const name = path.split(".").filter(Boolean).pop() ?? type;
  const selected = selectedPaths.includes(path);
  const primarySelected = path === selectedPath;
  const children: ReactNode[] = [];
  const controls = node.controls;

  const addControl = (entry: unknown, entryPath: string) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) return;
    const record = entry as Record<string, unknown>;
    if (typeof record.type === "string") {
      children.push(renderPreviewNode(record, entryPath, selectedPath, selectedPaths, multiSelectMode, onSelect, onDrag, onResize, false, textureAssets));
      return;
    }
    Object.entries(record).forEach(([key, value]) => {
      if (value && typeof value === "object" && !Array.isArray(value)) {
        children.push(renderPreviewNode(value as Record<string, unknown>, entryPath + "." + key, selectedPath, selectedPaths, multiSelectMode, onSelect, onDrag, onResize, false, textureAssets));
      }
    });
  };

  if (Array.isArray(controls)) controls.forEach((entry, index) => addControl(entry, path + ".controls." + index));
  else if (controls && typeof controls === "object") {
    Object.entries(controls as Record<string, unknown>).forEach(([key, value]) => addControl(value, path + ".controls." + key));
  }

  if (isRoot) {
    return <div key={path} className="plain-preview-root">{children}</div>;
  }

  const style = getAnchoredElementStyle(node);
  const select = (additive = false) => onSelect(path, additive);
  const dragProps = {
    onPointerDown: (event: ReactPointerEvent<HTMLElement>) => {
      if (event.button !== 0) return;
      event.stopPropagation();
      event.currentTarget.setPointerCapture(event.pointerId);
      if (!event.shiftKey && !multiSelectMode) select(false);
    },
    onPointerMove: (event: ReactPointerEvent<HTMLElement>) => {
      event.stopPropagation();
      if (event.buttons === 1) onDrag(path, event.movementX, event.movementY);
    },
    onPointerUp: (event: ReactPointerEvent<HTMLElement>) => {
      event.stopPropagation();
      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    },
  };
  const canResize = primarySelected && Array.isArray(node.size) && node.size.length >= 2
    && node.size.slice(0, 2).every((value) => typeof value === "number" || (typeof value === "string" && /^-?\\d+(\\.\\d+)?(px)?$/.test(value.trim())));
  const resizeHandle = canResize ? (
    <span
      className="plain-resize-handle"
      role="presentation"
      title="Drag to resize"
      onPointerDown={(event) => {
        event.stopPropagation();
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        event.stopPropagation();
        if (event.buttons === 1) onResize(path, event.movementX, event.movementY);
      }}
      onPointerUp={(event) => {
        event.stopPropagation();
        if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
      }}
    />
  ) : null;
  if (type === "panel") {
    return (
      <div key={path} className={selected ? "plain-sim-panel sim-selected" : "plain-sim-panel"} style={{ ...style, touchAction: "none", cursor: "grab" }} {...dragProps} onClick={(event) => { event.stopPropagation(); select(event.shiftKey || multiSelectMode); }} title={name}>
        {children}
        {resizeHandle}
      </div>
    );
  }
  if (type === "label") {
    return (
      <button key={path} type="button" className={selected ? "plain-sim-label sim-selected" : "plain-sim-label"} style={{ ...style, color: typeof node.color === "string" ? node.color : "#FFFFFF", touchAction: "none", cursor: "grab" }} {...dragProps} onClick={(event) => { event.stopPropagation(); select(); }}>
        {typeof node.text === "string" ? node.text : name}
        {resizeHandle}
      </button>
    );
  }
  if (type === "button") {
    return (
      <div key={path} role="button" tabIndex={0} className={selected ? "plain-sim-button sim-selected" : "plain-sim-button"} style={{ ...style, touchAction: "none", cursor: "grab" }} {...dragProps} onClick={(event) => { event.stopPropagation(); select(); }}>
        {getNestedLabelText(node) || name}
        {resizeHandle}
      </div>
    );
  }
  if (type === "image") {
    return (
      <button key={path} type="button" className={selected ? "plain-sim-image sim-selected" : "plain-sim-image"} style={{ ...style, touchAction: "none", cursor: "grab" }} {...dragProps} onClick={(event) => { event.stopPropagation(); select(); }}>
        {(() => {
          const texturePath = typeof node.texture === "string" ? node.texture.replaceAll("\\", "/").replace(/^\/+/, "") : "";
          const textureKey = Object.keys(textureAssets).find((key) => key === texturePath || key.endsWith("/" + texturePath) || key.split("/").pop() === texturePath.split("/").pop());
          return textureKey ? <img src={textureAssets[textureKey]} alt={name} draggable={false} /> : <span className="texture-missing">▧<small>{texturePath.split("/").pop() || name}</small></span>;
        })()}
        {resizeHandle}
      </button>
    );
  }
  return null;
}

function getFirstNestedLabel(node: Record<string, unknown>): Record<string, unknown> | null {
  const controls = node.controls;
  const visit = (value: unknown): Record<string, unknown> | null => {
    if (Array.isArray(value)) {
      for (const child of value) { const found = visit(child); if (found) return found; }
      return null;
    }
    if (!value || typeof value !== "object") return null;
    const record = value as Record<string, unknown>;
    if (record.type === "label") return record;
    for (const child of Object.values(record)) { const found = visit(child); if (found) return found; }
    return null;
  };
  return visit(controls);
}

function getNestedLabelText(node: Record<string, unknown>): string {
  if (typeof node.text === "string") return node.text;
  for (const child of Object.values(node)) {
    if (child && typeof child === "object" && !Array.isArray(child)) {
      const record = child as Record<string,unknown>;
      if (record.type === "label" && typeof record.text === "string") return record.text;
      const nested = getNestedLabelText(record);
      if (nested) return nested;
    }
  }
  return "";
}

function getNodeAtPath(content: string, path: string): Record<string, unknown> | null {
  try {
    let current: unknown = JSON.parse(content);
    for (const segment of path.split(".")) {
      if (Array.isArray(current)) current = current[Number(segment)];
      else if (current && typeof current === "object") current = (current as Record<string, unknown>)[segment];
      else return null;
    }
    return current && typeof current === "object" && !Array.isArray(current) ? current as Record<string, unknown> : null;
  } catch { return null; }
}

function getMutableNodeAtPath(root: unknown, segments: string[]): unknown {
  let current = root;
  for (const segment of segments) {
    if (Array.isArray(current)) current = current[Number(segment)];
    else if (current && typeof current === "object") current = (current as Record<string, unknown>)[segment];
    else return null;
  }
  return current;
}

type UiTreeElement = { name: string; type: string; path: string; depth: number; labelIndex: number | null };

function analyzeTextureUsage(files: ProjectFile[], assets: Record<string, string>) {
  const assetPaths = Object.keys(assets);
  const byName = new Map<string, string[]>();
  for (const path of assetPaths) { const name = path.split("/").pop()?.toLowerCase() ?? path.toLowerCase(); byName.set(name, [...(byName.get(name) ?? []), path]); }
  const assetUsage: Record<string, number> = Object.fromEntries(assetPaths.map((path) => [path, 0]));
  const broken: { path: string; file: string; reason: string }[] = [];
  const visit = (value: unknown, filePath: string): void => {
    if (Array.isArray(value)) { value.forEach((item) => visit(item, filePath)); return; }
    if (!value || typeof value !== "object") return;
    const record = value as Record<string, unknown>;
    if (typeof record.texture === "string" && record.texture.trim()) {
      const reference = record.texture.trim();
      if (Object.prototype.hasOwnProperty.call(assets, reference)) assetUsage[reference] = (assetUsage[reference] ?? 0) + 1;
      else { const name = reference.split("/").pop()?.toLowerCase() ?? reference.toLowerCase(); const matches = byName.get(name) ?? []; if (matches.length === 1) assetUsage[matches[0]] = (assetUsage[matches[0]] ?? 0) + 1; else broken.push({ path: reference, file: filePath, reason: matches.length ? "Ambiguous filename" : "Asset not found" }); }
    }
    Object.values(record).forEach((child) => visit(child, filePath));
  };
  files.filter((file) => file.path.toLowerCase().endsWith(".json")).forEach((file) => { try { visit(JSON.parse(file.content), file.path); } catch { /* malformed JSON is handled by validation */ } });
  const unused = assetPaths.filter((path) => (assetUsage[path] ?? 0) === 0);
  return { assetUsage, unused, broken };
}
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


function Anvil() {
  return <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M7 10h34l-4 9H12L7 10Z" /><path d="M13 22h22l-4 8H17l-4-8Z" /><path d="M19 33h10l-2 6h-6l-2-6Z" /></svg>;
}

export default App;
