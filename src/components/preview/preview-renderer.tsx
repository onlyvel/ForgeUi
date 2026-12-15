import type { ReactNode, PointerEvent as ReactPointerEvent } from "react";

export function getAnchoredElementStyle(node: Record<string, unknown> | null): Record<string, string> {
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

export function toCssLength(value: unknown): string {
  if (typeof value === "number" && Number.isFinite(value)) return value + "px";
  if (typeof value === "string" && value.trim()) {
    const trimmed = value.trim();
    return /^-?\\d+(\\.\\d+)?$/.test(trimmed) ? trimmed + "px" : trimmed;
  }
  return "0px";
}

export function renderPreviewNode(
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

export function getFirstNestedLabel(node: Record<string, unknown>): Record<string, unknown> | null {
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

export function getNestedLabelText(node: Record<string, unknown>): string {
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
