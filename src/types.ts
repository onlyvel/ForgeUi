export type ProjectFile = { name: string; path: string; kind: string; content: string };
export type WorkspaceProject = { id: string; name: string; files: ProjectFile[]; activeFile: string; updatedAt: number };
export type ForgePreferences = { theme: "dark" | "light"; defaultResolution: string; autosaveDelay: number; snapToGrid: boolean; showLineNumbers: boolean; wordWrap: boolean; showCanvasGrid: boolean };
export type UiTreeElement = { name: string; type: string; path: string; depth: number; labelIndex: number | null };

export const DEFAULT_PREFERENCES: ForgePreferences = {
  theme: "dark",
  defaultResolution: "16:9",
  autosaveDelay: 450,
  snapToGrid: false,
  showLineNumbers: true,
  wordWrap: false,
  showCanvasGrid: true,
};