import type { ProjectFile, UiTreeElement } from "../types";

export function validateUiDocument(parsed: unknown, textureAssets: Record<string, string> = {}): string[] {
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


export function getNodeAtPath(content: string, path: string): Record<string, unknown> | null {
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

export function getMutableNodeAtPath(root: unknown, segments: string[]): unknown {
  let current = root;
  for (const segment of segments) {
    if (Array.isArray(current)) current = current[Number(segment)];
    else if (current && typeof current === "object") current = (current as Record<string, unknown>)[segment];
    else return null;
  }
  return current;
}


export function analyzeTextureUsage(files: ProjectFile[], assets: Record<string, string>) {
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
export function collectUiTreeElements(content: string): UiTreeElement[] {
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
